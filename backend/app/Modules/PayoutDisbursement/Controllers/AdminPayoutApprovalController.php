<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\PayoutDisbursement\Jobs\ProcessPayoutDisbursementJob;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Modules\PayoutDisbursement\Resources\WithdrawalRequestResource;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Services\AuditLogger;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class AdminPayoutApprovalController extends Controller
{
    /**
     * GET /api/payouts/admin/queue
     * List pending payouts with query limit to prevent memory spikes.
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', WithdrawalStatus::PENDING->value);

        $queue = WithdrawalRequest::query()
            ->when($status, fn ($query) => $query->where('status', $status))
            ->orderBy('created_at', 'asc')
            ->limit(100)
            ->get();

        return response()->json([
            'data' => WithdrawalRequestResource::collection($queue),
        ]);
    }

    /**
     * POST /api/payouts/admin/{id}/approve
     * Atomically locks status to PROCESSING and dispatches async disbursement job.
     */
    public function approve(int $id, Request $request): JsonResponse
    {
        $locked = WithdrawalRequest::query()
            ->where('id', $id)
            ->where('status', WithdrawalStatus::PENDING)
            ->update(['status' => WithdrawalStatus::PROCESSING]);

        if (! $locked) {
            return response()->json([
                'message' => 'Withdrawal request is already processing or has been finalized.',
            ], 409);
        }

        $withdrawal = WithdrawalRequest::findOrFail($id);

        // Record immutable audit log
        AuditLogger::record(
            action: 'PAYOUT_APPROVED',
            targetType: WithdrawalRequest::class,
            targetId: $withdrawal->id,
            payload: [
                'amount'         => (float) $withdrawal->amount,
                'method'         => $withdrawal->method?->value ?? (string) $withdrawal->method,
                'account_number' => $withdrawal->account_number,
                'recipient_id'   => $withdrawal->user_id,
            ],
            request: $request
        );

        // Dispatch background disbursement job to decouple external gateway latency from the HTTP response
        ProcessPayoutDisbursementJob::dispatch($withdrawal->id);

        return response()->json([
            'message' => 'Payout approved and queued for disbursement.',
            'data'    => new WithdrawalRequestResource($withdrawal->fresh()),
        ], 200);
    }

    /**
     * POST /api/payouts/admin/{id}/reject
     * Rejects request and refunds the debited amount back to user's wallet.
     */
    public function reject(
        int $id,
        Request $request,
        WalletBalanceInterface $walletBalance
    ): JsonResponse {
        return DB::transaction(function () use ($id, $request, $walletBalance) {
            $withdrawal = WithdrawalRequest::query()
                ->where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($withdrawal->status !== WithdrawalStatus::PENDING) {
                return response()->json([
                    'message' => 'Only pending withdrawal requests can be rejected.',
                ], 400);
            }

            $reason = (string) $request->input('reason', 'Rejected by administrator.');

            $withdrawal->update([
                'status'         => WithdrawalStatus::REJECTED,
                'failure_reason' => $reason,
                'processed_at'   => now(),
            ]);

            $refundReference = 'REF-' . $withdrawal->reference;
            $amount = Money::fromETB((float) $withdrawal->amount);
            $credited = $walletBalance->credit($withdrawal->user_id, $amount, $refundReference);

            if (! $credited) {
                throw new RuntimeException('Failed to refund funds to user wallet.');
            }

            // Record immutable audit log of administrative rejection & refund
            AuditLogger::record(
                action: 'PAYOUT_REJECTED',
                targetType: WithdrawalRequest::class,
                targetId: $withdrawal->id,
                payload: [
                    'amount'           => (float) $withdrawal->amount,
                    'reason'           => $reason,
                    'recipient_id'     => $withdrawal->user_id,
                    'refund_reference' => $refundReference,
                ],
                request: $request
            );

            return response()->json([
                'message' => 'Withdrawal request rejected and funds refunded to user wallet.',
                'data'    => new WithdrawalRequestResource($withdrawal->fresh()),
            ]);
        });
    }
}
