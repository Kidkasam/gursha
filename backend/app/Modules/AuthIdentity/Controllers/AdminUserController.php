<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Resources\UserResource;
use App\Shared\Enums\UserRole;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\ApiPagination;
use App\Shared\Support\SessionPurger;
use App\Shared\Support\SqlSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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

        if ($search !== '') {
            $pattern = SqlSearch::likePattern($search);
            $query->where(function ($sub) use ($pattern): void {
                $sub->whereRaw('LOWER(name) LIKE ?', [$pattern])
                    ->orWhereRaw('LOWER(phone) LIKE ?', [$pattern])
                    ->orWhereRaw("LOWER(COALESCE(email, '')) LIKE ?", [$pattern])
                    ->orWhereRaw("LOWER(COALESCE(company_name, '')) LIKE ?", [$pattern]);
            });
        }

        $paginator = $query->paginate($perPage);

        $summaryRow = User::query()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('COALESCE(SUM(CASE WHEN role = ? THEN 1 ELSE 0 END), 0) as viewers', [UserRole::VIEWER->value])
            ->selectRaw('COALESCE(SUM(CASE WHEN role = ? THEN 1 ELSE 0 END), 0) as advertisers', [UserRole::ADVERTISER->value])
            ->selectRaw('COALESCE(SUM(CASE WHEN role = ? THEN 1 ELSE 0 END), 0) as admins', [UserRole::ADMIN->value])
            ->selectRaw('COALESCE(SUM(CASE WHEN suspended_at IS NOT NULL THEN 1 ELSE 0 END), 0) as suspended')
            ->first();

        return response()->json([
            'data' => UserResource::collection($paginator->items()),
            'meta' => ApiPagination::meta($paginator),
            'summary' => [
                'total' => (int) ($summaryRow->total ?? 0),
                'viewers' => (int) ($summaryRow->viewers ?? 0),
                'advertisers' => (int) ($summaryRow->advertisers ?? 0),
                'admins' => (int) ($summaryRow->admins ?? 0),
                'suspended' => (int) ($summaryRow->suspended ?? 0),
            ],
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
        $target = User::findOrFail($id);

        if ((int) $target->id === (int) $actor->id || $target->isAdmin()) {
            return response()->json([
                'message' => 'Administrator roles cannot be modified through this endpoint.',
            ], 422);
        }

        $previousRole = $target->role?->value ?? (string) $target->role;
        $nextRole = UserRole::from($validated['role']);
        $companyName = array_key_exists('company_name', $validated) && trim((string) $validated['company_name']) !== ''
            ? trim((string) $validated['company_name'])
            : $target->company_name;

        $target->forceFill([
            'role' => $nextRole,
            'company_name' => $companyName,
        ])->save();

        AuditLogger::record(
            action: 'USER_ROLE_UPDATED',
            targetType: User::class,
            targetId: $target->id,
            payload: [
                'from_role' => $previousRole,
                'to_role' => $nextRole->value,
                'company_name' => $companyName,
            ],
            request: $request
        );

        return response()->json([
            'message' => 'User role updated successfully.',
            'data' => new UserResource($target->fresh()),
        ], 200);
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

        return response()->json([
            'message' => $shouldSuspend ? 'User account suspended cleanly.' : 'User account reactivated.',
            'data' => new UserResource($target->fresh()),
        ], 200);
    }
}
