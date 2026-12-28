<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Resources\UserResource;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\ApiPagination;
use App\Shared\Support\LifecycleNotifier;
use App\Shared\Support\SessionPurger;
use App\Shared\Support\SqlSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminUserController extends Controller
{
    /**
     * GET /api/auth/admin/users
     * List registered accounts with search, role/status filters, and summary counts.
     */
    public function index(Request $request): JsonResponse
    {
        $role = strtolower(trim((string) $request->query('role', 'all')));
        $status = strtolower(trim((string) $request->query('status', 'all')));
        $kyb = strtolower(trim((string) $request->query('kyb', 'all')));
        $search = trim((string) $request->query('q', ''));
        $perPage = ApiPagination::resolvePerPage($request, 25);

        $query = User::query()->latest('id');

        if (in_array($role, [UserRole::VIEWER->value, UserRole::ADVERTISER->value, UserRole::ADMIN->value], true)) {
            $query->where('role', $role);
        }

        if ($status === 'suspended') {
            $query->whereNotNull('suspended_at');
        } elseif ($status === 'active') {
            $query->whereNull('suspended_at');
        }

        if (in_array($kyb, ['unverified', 'pending', 'verified', 'rejected'], true)) {
            $query->where('kyb_status', $kyb);
        }

        if ($search !== '') {
            $pattern = SqlSearch::likePattern($search);
            $query->where(function ($sub) use ($pattern): void {
                $sub->whereRaw('LOWER(name) LIKE ?', [$pattern])
                    ->orWhereRaw('LOWER(phone) LIKE ?', [$pattern])
                    ->orWhereRaw("LOWER(COALESCE(email, '')) LIKE ?", [$pattern])
                    ->orWhereRaw("LOWER(COALESCE(company_name, '')) LIKE ?", [$pattern])
                    ->orWhereRaw("LOWER(COALESCE(tin_number, '')) LIKE ?", [$pattern]);
            });
        }

        $paginator = $query->paginate($perPage);

        $summary = Cache::remember('admin:users:summary', now()->addSeconds(45), static function (): array {
            $summaryRow = User::query()
                ->selectRaw('COUNT(*) as total')
                ->selectRaw('COALESCE(SUM(CASE WHEN role = ? THEN 1 ELSE 0 END), 0) as viewers', [UserRole::VIEWER->value])
                ->selectRaw('COALESCE(SUM(CASE WHEN role = ? THEN 1 ELSE 0 END), 0) as advertisers', [UserRole::ADVERTISER->value])
                ->selectRaw('COALESCE(SUM(CASE WHEN role = ? THEN 1 ELSE 0 END), 0) as admins', [UserRole::ADMIN->value])
                ->selectRaw('COALESCE(SUM(CASE WHEN suspended_at IS NOT NULL THEN 1 ELSE 0 END), 0) as suspended')
                ->selectRaw('COALESCE(SUM(CASE WHEN role = ? AND kyb_status = ? THEN 1 ELSE 0 END), 0) as pending_kyb', [UserRole::ADVERTISER->value, 'pending'])
                ->first();

            return [
                'total' => (int) ($summaryRow->total ?? 0),
                'viewers' => (int) ($summaryRow->viewers ?? 0),
                'advertisers' => (int) ($summaryRow->advertisers ?? 0),
                'admins' => (int) ($summaryRow->admins ?? 0),
                'suspended' => (int) ($summaryRow->suspended ?? 0),
                'pending_kyb' => (int) ($summaryRow->pending_kyb ?? 0),
            ];
        });

        return response()->json([
            'data' => UserResource::collection($paginator->items()),
            'meta' => ApiPagination::meta($paginator),
            'summary' => $summary,
        ], 200);
    }

    /**
     * PATCH /api/auth/admin/users/{id}/role
     * Promote or switch non-admin accounts between viewer and advertiser roles.
     */
    public function updateRole(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'role' => ['required', 'string', 'in:viewer,advertiser'],
            'company_name' => ['nullable', 'string', 'max:120'],
        ]);

        $actor = $request->user();

        /** @var array{status: int, payload: array<string, mixed>, audit?: array<string, mixed>} $result */
        $result = DB::transaction(function () use ($actor, $id, $validated): array {
            $target = User::query()->lockForUpdate()->findOrFail($id);

            if ((int) $target->id === (int) $actor->id || $target->isAdmin()) {
                return [
                    'status' => 422,
                    'payload' => [
                        'message' => 'Administrator roles cannot be modified through this endpoint.',
                    ],
                ];
            }

            $previousRole = $target->role->value;
            $nextRole = UserRole::from($validated['role']);
            $companyName = array_key_exists('company_name', $validated) && trim((string) $validated['company_name']) !== ''
                ? trim((string) $validated['company_name'])
                : $target->company_name;

            if ($previousRole === UserRole::ADVERTISER->value && $nextRole !== UserRole::ADVERTISER) {
                $hasOpenCampaigns = Campaign::query()
                    ->where('advertiser_id', $target->id)
                    ->where(function ($sub): void {
                        $sub->whereIn('status', [
                            CampaignStatus::ACTIVE->value,
                            CampaignStatus::PAUSED->value,
                            CampaignStatus::PENDING_REVIEW->value,
                        ])->orWhere('remaining_budget', '>', 0);
                    })
                    ->exists();

                if ($hasOpenCampaigns) {
                    return [
                        'status' => 422,
                        'payload' => [
                            'message' => 'Cannot switch role while this advertiser has active, pending review, paused, or funded campaigns.',
                        ],
                    ];
                }
            }

            if ($previousRole === UserRole::VIEWER->value && $nextRole !== UserRole::VIEWER) {
                $hasOpenPayouts = WithdrawalRequest::query()
                    ->where('user_id', $target->id)
                    ->whereIn('status', [
                        WithdrawalStatus::PENDING->value,
                        WithdrawalStatus::PROCESSING->value,
                    ])
                    ->exists();

                if ($hasOpenPayouts) {
                    return [
                        'status' => 422,
                        'payload' => [
                            'message' => 'Cannot switch role while this user has pending or processing payout requests.',
                        ],
                    ];
                }
            }

            $roleChanged = $previousRole !== $nextRole->value;

            $target->forceFill([
                'role' => $nextRole,
                'company_name' => $companyName,
                ...($roleChanged ? ['remember_token' => Str::random(60)] : []),
            ])->save();

            if ($roleChanged) {
                $target->tokens()->delete();
                SessionPurger::purgeDatabaseSessions($target->id);
            }

            return [
                'status' => 200,
                'payload' => [
                    'message' => 'User role updated successfully.',
                    'data' => new UserResource($target->fresh()),
                ],
                'audit' => [
                    'target_id' => $target->id,
                    'from_role' => $previousRole,
                    'to_role' => $nextRole->value,
                    'company_name' => $companyName,
                ],
            ];
        });

        if ($result['status'] !== 200) {
            return response()->json($result['payload'], $result['status']);
        }

        Cache::forget('admin:users:summary');

        AuditLogger::record(
            action: 'USER_ROLE_UPDATED',
            targetType: User::class,
            targetId: $result['audit']['target_id'],
            payload: [
                'from_role' => $result['audit']['from_role'],
                'to_role' => $result['audit']['to_role'],
                'company_name' => $result['audit']['company_name'],
            ],
            request: $request
        );

        return response()->json($result['payload'], 200);
    }

    /**
     * PATCH /api/auth/admin/users/{id}/suspension
     * Suspend or reactivate a non-admin account, revoking sessions when suspended.
     */
    public function updateSuspension(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'suspended' => ['required', 'boolean'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $actor = $request->user();
        $target = User::findOrFail($id);

        if ((int) $target->id === (int) $actor->id || $target->isAdmin()) {
            return response()->json([
                'message' => 'Administrator accounts cannot be suspended.',
            ], 422);
        }

        $shouldSuspend = (bool) $validated['suspended'];
        $reason = trim((string) ($validated['reason'] ?? '')) ?: null;

        if ($shouldSuspend) {
            $target->forceFill([
                'suspended_at' => now(),
                'suspension_reason' => $reason ?: 'Suspended by platform administrator.',
                'remember_token' => Str::random(60),
            ])->save();

            $target->tokens()->delete();
            SessionPurger::purgeDatabaseSessions($target->id);
        } else {
            $target->forceFill([
                'suspended_at' => null,
                'suspension_reason' => null,
            ])->save();
        }

        AuditLogger::record(
            action: $shouldSuspend ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
            targetType: User::class,
            targetId: $target->id,
            payload: [
                'reason' => $target->suspension_reason,
                'phone' => $target->phone,
            ],
            request: $request
        );

        Cache::forget('admin:users:summary');

        return response()->json([
            'message' => $shouldSuspend ? 'User account suspended cleanly.' : 'User account reactivated.',
            'data' => new UserResource($target->fresh()),
        ], 200);
    }

    /**
     * PATCH /api/auth/admin/users/{id}/kyb
     * Approve or reject an advertiser's Ethiopian TIN and business registration submission.
     */
    public function reviewKyb(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'action' => ['required', 'string', 'in:approve,reject'],
            'reason' => ['required_if:action,reject', 'nullable', 'string', 'min:4', 'max:255'],
        ]);

        $target = User::findOrFail($id);

        if (! $target->isAdvertiser()) {
            return response()->json([
                'message' => 'Business KYB verification applies only to advertiser accounts.',
            ], 422);
        }

        $action = $validated['action'];

        if ($action === 'approve') {
            if (empty($target->tin_number) || empty($target->business_license_path)) {
                return response()->json([
                    'message' => 'Advertiser must submit both Ethiopian TIN and a business license document before approval.',
                ], 422);
            }

            $target->forceFill([
                'kyb_status' => 'verified',
                'advertiser_verified_at' => now(),
                'kyb_rejection_reason' => null,
            ])->save();

            Cache::forget('admin:users:summary');

            AuditLogger::record(
                action: 'ADVERTISER_KYB_APPROVED',
                targetType: User::class,
                targetId: $target->id,
                payload: [
                    'company_name' => $target->company_name,
                    'tin_number' => $target->tin_number,
                ],
                request: $request
            );

            LifecycleNotifier::notifyIfEmailVerified(
                $target,
                PlatformEventNotification::advertiserKybApproved(
                    (string) ($target->company_name ?: $target->name),
                    (string) $target->tin_number
                )
            );

            return response()->json([
                'message' => 'Advertiser business verification (KYB) approved cleanly.',
                'data' => new UserResource($target->fresh()),
            ], 200);
        }

        $reason = trim((string) $validated['reason']);

        $target->forceFill([
            'kyb_status' => 'rejected',
            'advertiser_verified_at' => null,
            'kyb_rejection_reason' => $reason,
        ])->save();

        Cache::forget('admin:users:summary');

        AuditLogger::record(
            action: 'ADVERTISER_KYB_REJECTED',
            targetType: User::class,
            targetId: $target->id,
            payload: [
                'company_name' => $target->company_name,
                'tin_number' => $target->tin_number,
                'reason' => $reason,
            ],
            request: $request
        );

        LifecycleNotifier::notifyIfEmailVerified(
            $target,
            PlatformEventNotification::advertiserKybRejected(
                (string) ($target->company_name ?: $target->name),
                $reason
            )
        );

        return response()->json([
            'message' => 'Advertiser business verification rejected cleanly.',
            'data' => new UserResource($target->fresh()),
        ], 200);
    }
}
