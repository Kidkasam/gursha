<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PayoutDisbursement\Actions\RefundRejectedWithdrawalAction;
use App\Modules\PayoutDisbursement\Jobs\ProcessPayoutDisbursementJob;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Modules\PayoutDisbursement\Resources\WithdrawalRequestResource;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminPayoutApprovalController extends Controller
{
    /**
     * GET /api/payouts/admin/queue
     * List payouts using SQL pagination to keep admin queue queries bounded.
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', WithdrawalStatus::PENDING->value);
        $perPage = ApiPagination::resolvePerPage($request);

        $paginator = WithdrawalRequest::query()
            ->when($status && $status !== 'all', fn ($query) => $query->where('status', $status))
            ->orderBy('created_at', 'asc')
            ->orderBy('id', 'asc')
            ->paginate($perPage);

        return response()->json([
            'data' => WithdrawalRequestResource::collection($paginator->items()),
            'meta' => ApiPagination::meta($paginator),
        ]);
    }

    /**
     * POST /api/payouts/admin/{id}/approve
     * Atomically locks status to PROCESSING and dispatches async disbursement job after commit.
     */
    public function approve(int $id, Request $request): JsonResponse
    {
        $withdrawal = DB::transaction(function () use ($id, $request): ?WithdrawalRequest {
            $record = WithdrawalRequest::query()
                ->where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($record->status !== WithdrawalStatus::PENDING) {
                return null;
            }

            $record->update(['status' => WithdrawalStatus::PROCESSING]);

            AuditLogger::record(
                action: 'PAYOUT_APPROVED',
                targetType: WithdrawalRequest::class,
                targetId: $record->id,
                payload: [
                    'amount' => (float) $record->amount,
                    'method' => $record->method?->value ?? (string) $record->method,
                    'account_number' => $record->account_number,
                    'recipient_id' => $record->user_id,
                ],
                request: $request
            );

            ProcessPayoutDisbursementJob::dispatch($record->id)->afterCommit();

            return $record->fresh();
        });

        if (! $withdrawal) {
            return response()->json([
                'message' => 'Withdrawal request is already processing or has been finalized.',
            ], 409);
        }

        return response()->json([
            'message' => 'Payout approved and queued for disbursement.',
            'data' => new WithdrawalRequestResource($withdrawal),
        ], 200);
    }

    /**
     * POST /api/payouts/admin/{id}/reject
     * Rejects request and reverses the debited amount back to user's wallet.
     */
    public function reject(
        int $id,
        Request $request,
        RefundRejectedWithdrawalAction $refundAction
    ): JsonResponse {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);
        $reason = trim((string) ($validated['reason'] ?? '')) ?: 'Rejected by administrator.';

        $rejected = DB::transaction(function () use ($id, $reason, $request, $refundAction): ?WithdrawalRequest {
            $withdrawal = $refundAction->execute($id, $reason, [WithdrawalStatus::PENDING]);

            if (! $withdrawal) {
                return null;
            }

            AuditLogger::record(
                action: 'PAYOUT_REJECTED',
                targetType: WithdrawalRequest::class,
                targetId: $withdrawal->id,
                payload: [
                    'amount' => (float) $withdrawal->amount,
                    'reason' => $reason,
                    'recipient_id' => $withdrawal->user_id,
                    'refund_reference' => 'REF-' . $withdrawal->reference,
                ],
                request: $request
            );

            return $withdrawal;
        });

        if (! $rejected) {
            return response()->json([
                'message' => 'Only pending withdrawal requests can be rejected.',
            ], 400);
        }

        return response()->json([
            'message' => 'Withdrawal request rejected and funds refunded to user wallet.',
            'data' => new WithdrawalRequestResource($rejected),
        ]);
    }
}
