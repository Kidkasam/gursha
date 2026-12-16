<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\AutoVerifyBankDepositAction;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\ApiPagination;
use App\Shared\Support\LifecycleNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminDepositApprovalController extends Controller
{
    /**
     * GET /api/campaigns/admin/deposits
     * List manual bank / gateway campaign deposits for admin verification.
     */
    public function index(Request $request): JsonResponse
    {
        $status = strtolower(trim((string) $request->query('status', 'pending')));
        $gateway = strtolower(trim((string) $request->query('gateway', 'all')));
        $perPage = ApiPagination::resolvePerPage($request);

        $paginator = CampaignDeposit::query()
            ->with(['campaign:id,title,status,budget,remaining_budget', 'advertiser:id,name,phone,email,company_name'])
            ->when($status !== '' && $status !== 'all', fn ($q) => $q->where('status', $status))
            ->when($gateway !== '' && $gateway !== 'all', fn ($q) => $q->where('gateway', $gateway))
            ->latest('id')
            ->paginate($perPage);

        $items = $paginator->getCollection()->map(static fn (CampaignDeposit $deposit): array => [
            'id' => $deposit->id,
            'campaign_id' => $deposit->campaign_id,
            'campaign_title' => $deposit->campaign?->title,
            'campaign_status' => $deposit->campaign?->status?->value ?? $deposit->campaign?->status,
            'advertiser_id' => $deposit->advertiser_id,
            'advertiser_name' => $deposit->advertiser?->company_name ?: $deposit->advertiser?->name,
            'advertiser_phone' => $deposit->advertiser?->phone,
            'reference' => $deposit->reference,
            'amount' => (float) $deposit->amount,
            'gateway' => $deposit->gateway,
            'bank_provider' => $deposit->bank_provider,
            'gateway_reference' => $deposit->gateway_reference,
            'status' => $deposit->status,
            'proof_note' => $deposit->proof_note,
            'admin_note' => $deposit->admin_note,
            'completed_at' => $deposit->completed_at?->toIso8601String(),
            'created_at' => $deposit->created_at?->toIso8601String(),
        ])->all();

        return response()->json([
            'data' => $items,
            'meta' => ApiPagination::meta($paginator),
        ]);
    }

    /**
     * POST /api/campaigns/admin/deposits/{id}/approve
     * Verify manual bank transfer proof and credit campaign escrow atomically.
     */
    public function approve(int $id, Request $request, FinalizeCampaignDepositAction $finalizer): JsonResponse
    {
        $validated = $request->validate([
            'admin_note' => ['nullable', 'string', 'max:255'],
        ]);

        $deposit = CampaignDeposit::findOrFail($id);

        if ($deposit->status !== 'pending') {
            return response()->json([
                'message' => 'This deposit has already been finalized.',
            ], 422);
        }

        if (! empty($validated['admin_note'])) {
            $deposit->update(['admin_note' => trim((string) $validated['admin_note'])]);
        }

        $finalized = $finalizer->execute($deposit, $deposit->gateway_reference);

        if (! $finalized) {
            return response()->json([
                'message' => 'Deposit already completed.',
            ], 422);
        }

        $fresh = $deposit->fresh(['campaign', 'advertiser']);

        AuditLogger::record(
            action: 'DEPOSIT_APPROVED',
            targetType: CampaignDeposit::class,
            targetId: $fresh->id,
            payload: [
                'campaign_id' => $fresh->campaign_id,
                'amount' => (float) $fresh->amount,
                'gateway' => $fresh->gateway,
                'gateway_reference' => $fresh->gateway_reference,
                'admin_note' => $fresh->admin_note,
            ],
            request: $request
        );

        return response()->json([
            'message' => 'Deposit verified and campaign escrow credited.',
            'data' => [
                'id' => $fresh->id,
                'status' => $fresh->status,
                'campaign_id' => $fresh->campaign_id,
                'campaign_status' => $fresh->campaign?->status?->value ?? $fresh->campaign?->status,
                'remaining_budget' => (float) ($fresh->campaign?->remaining_budget ?? 0),
            ],
        ]);
    }

    /**
     * POST /api/campaigns/admin/deposits/{id}/reject
     */
    public function reject(int $id, Request $request): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:4', 'max:255'],
        ]);

        $reason = trim((string) $validated['reason']);

        $rejected = DB::transaction(function () use ($id, $reason, $request): ?CampaignDeposit {
            $deposit = CampaignDeposit::query()
                ->with(['campaign', 'advertiser'])
                ->where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($deposit->status !== 'pending') {
                return null;
            }

            $deposit->update([
                'status' => 'failed',
                'admin_note' => $reason,
            ]);

            AuditLogger::record(
                action: 'DEPOSIT_REJECTED',
                targetType: CampaignDeposit::class,
                targetId: $deposit->id,
                payload: [
                    'campaign_id' => $deposit->campaign_id,
                    'amount' => (float) $deposit->amount,
                    'gateway' => $deposit->gateway,
                    'gateway_reference' => $deposit->gateway_reference,
                    'reason' => $reason,
                ],
                request: $request
            );

            $advertiser = $deposit->advertiser;
            $campaignTitle = (string) ($deposit->campaign?->title ?? "Campaign #{$deposit->campaign_id}");
            $ref = (string) ($deposit->gateway_reference ?: $deposit->reference);
            $amountEtb = number_format((float) $deposit->amount, 2);

            DB::afterCommit(static function () use ($advertiser, $campaignTitle, $ref, $amountEtb, $reason): void {
                LifecycleNotifier::notifyIfEmailVerified(
                    $advertiser,
                    PlatformEventNotification::depositRejected($campaignTitle, $ref, $amountEtb, $reason)
                );
            });

            return $deposit->fresh();
        });

        if (! $rejected) {
            return response()->json([
                'message' => 'This deposit has already been finalized.',
            ], 422);
        }

        return response()->json([
            'message' => 'Deposit proof rejected cleanly.',
            'data' => [
                'id' => $rejected->id,
                'status' => $rejected->status,
                'admin_note' => $rejected->admin_note,
            ],
        ]);
    }

    /**
     * POST /api/campaigns/admin/deposits/{id}/auto-verify
     * Re-check a pending manual bank deposit using verify.et API and credit escrow if settled.
     */
    public function autoVerify(
        int $id,
        Request $request,
        AutoVerifyBankDepositAction $autoVerify
    ): JsonResponse {
        $validated = $request->validate([
            'admin_note' => ['nullable', 'string', 'max:255'],
        ]);

        $deposit = CampaignDeposit::findOrFail($id);
        $result = $autoVerify->execute(
            $deposit,
            isset($validated['admin_note']) ? (string) $validated['admin_note'] : null,
            $request
        );

        if (! $result['verified']) {
            return response()->json([
                'message' => $result['message'],
                'verified' => false,
                'status' => $result['status'],
            ], 422);
        }

        $fresh = $deposit->fresh(['campaign']);

        return response()->json([
            'message' => $result['message'],
            'verified' => true,
            'status' => $result['status'],
            'data' => [
                'id' => $fresh->id,
                'status' => $fresh->status,
                'campaign_id' => $fresh->campaign_id,
                'campaign_status' => $fresh->campaign?->status?->value ?? $fresh->campaign?->status,
                'remaining_budget' => (float) ($fresh->campaign?->remaining_budget ?? 0),
                'admin_note' => $fresh->admin_note,
            ],
        ]);
    }
}
