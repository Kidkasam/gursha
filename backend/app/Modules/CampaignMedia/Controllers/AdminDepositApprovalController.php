<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\AutoVerifyBankDepositAction;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\CampaignMedia\Services\ChapaCheckoutService;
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
    public function approve(
        int $id,
        Request $request,
        FinalizeCampaignDepositAction $finalizer,
        ChapaCheckoutService $chapaCheckout
    ): JsonResponse {
        $validated = $request->validate([
            'admin_note' => ['nullable', 'string', 'max:255'],
        ]);

        $deposit = CampaignDeposit::findOrFail($id);

        if ($deposit->status !== 'pending') {
            return response()->json([
                'message' => 'This deposit has already been finalized.',
            ], 422);
        }

        // Never blindly approve unpaid Chapa gateway checkouts — always verify against Chapa API first.
        if ($deposit->gateway === 'chapa') {
            $verification = $chapaCheckout->verifyDeposit($deposit, $finalizer);

            if (! $verification['verified']) {
                return response()->json([
                    'message' => $verification['message'] ?? 'Payment is not completed on Chapa yet.',
                ], 422);
            }

            $fresh = $deposit->fresh(['campaign', 'advertiser']);

            if (! empty($validated['admin_note'])) {
                $fresh->update(['admin_note' => trim((string) $validated['admin_note'])]);
            }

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
                'message' => 'Chapa deposit verified and campaign escrow credited.',
                'data' => [
                    'id' => $fresh->id,
                    'status' => $fresh->status,
                    'campaign_id' => $fresh->campaign_id,
                    'campaign_status' => $fresh->campaign?->status?->value ?? $fresh->campaign?->status,
                    'remaining_budget' => (float) ($fresh->campaign?->remaining_budget ?? 0),
                ],
            ]);
        }

        if ($deposit->gateway !== 'manual_bank') {
            return response()->json([
                'message' => 'Only manual bank transfer proofs can be approved manually.',
            ], 422);
        }

        $outcome = $finalizer->executeWithOutcome($deposit, $deposit->gateway_reference);

        if ($outcome === FinalizeCampaignDepositAction::OUTCOME_FAILED_OR_CANCELLED) {
            return response()->json([
                'message' => 'This deposit was rejected or cancelled and cannot be approved.',
            ], 422);
        }

        if ($outcome === FinalizeCampaignDepositAction::OUTCOME_HELD_FOR_MANUAL_REFUND) {
            return response()->json([
                'message' => 'Deposit settled after campaign closure and was held for manual refund.',
            ], 422);
        }

        if ($outcome !== FinalizeCampaignDepositAction::OUTCOME_APPLIED) {
            return response()->json([
                'message' => 'Deposit already completed.',
            ], 422);
        }

        $fresh = $deposit->fresh(['campaign', 'advertiser']);

        if (! empty($validated['admin_note'])) {
            $fresh->update(['admin_note' => trim((string) $validated['admin_note'])]);
        }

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
        AutoVerifyBankDepositAction $autoVerify,
        ChapaCheckoutService $chapaCheckout,
        FinalizeCampaignDepositAction $finalizer
    ): JsonResponse {
        $validated = $request->validate([
            'admin_note' => ['nullable', 'string', 'max:255'],
        ]);

        $deposit = CampaignDeposit::findOrFail($id);

        if ($deposit->gateway === 'chapa') {
            if ($deposit->status !== 'pending') {
                return response()->json([
                    'message' => $deposit->isCompleted() ? 'Deposit already completed.' : 'This deposit has already been finalized.',
                    'verified' => $deposit->isCompleted(),
                    'status' => $deposit->status,
                ], $deposit->isCompleted() ? 200 : 422);
            }

            $result = $chapaCheckout->verifyDeposit($deposit, $finalizer);

            if (! $result['verified']) {
                return response()->json([
                    'message' => $result['message'],
                    'verified' => false,
                    'status' => $result['status'],
                ], 422);
            }

            $fresh = $deposit->fresh(['campaign']);
            $fresh->update([
                'admin_note' => mb_substr(
                    ! empty($validated['admin_note'])
                        ? trim((string) $validated['admin_note'])
                        : 'Verified via Chapa API',
                    0,
                    255
                ),
            ]);

            AuditLogger::record(
                action: 'DEPOSIT_AUTO_VERIFIED',
                targetType: CampaignDeposit::class,
                targetId: $fresh->id,
                payload: [
                    'campaign_id' => $fresh->campaign_id,
                    'amount' => (float) $fresh->amount,
                    'gateway' => $fresh->gateway,
                    'gateway_reference' => $fresh->gateway_reference,
                ],
                request: $request
            );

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
