<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PayoutDisbursement\Actions\RefundRejectedWithdrawalAction;
use App\Modules\PayoutDisbursement\Events\PayoutDisbursedEvent;
use App\Modules\PayoutDisbursement\Jobs\ProcessPayoutDisbursementJob;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Modules\PayoutDisbursement\Resources\WithdrawalRequestResource;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\ApiPagination;
use App\Shared\Support\CsvSanitizer;
use App\Shared\Support\LifecycleNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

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
     * POST /api/payouts/admin/{id}/complete-manual
     * Settles a pending or batch-processing payout manually with recorded transfer receipt reference.
     */
    public function completeManual(int $id, Request $request): JsonResponse
    {
        $validated = $request->validate([
            'gateway_reference' => ['required', 'string', 'min:4', 'max:120'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $gatewayRef = trim((string) $validated['gateway_reference']);
        $note = isset($validated['note']) && trim((string) $validated['note']) !== ''
            ? trim((string) $validated['note'])
            : null;

        $completed = DB::transaction(function () use ($id, $gatewayRef, $note, $request): ?WithdrawalRequest {
            $record = WithdrawalRequest::query()
                ->with('user')
                ->where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! in_array($record->status, [WithdrawalStatus::PENDING, WithdrawalStatus::PROCESSING], true)) {
                return null;
            }

            $this->finalizeCompletedRecord($record, $gatewayRef, $note);

            AuditLogger::record(
                action: 'PAYOUT_COMPLETED_MANUAL',
                targetType: WithdrawalRequest::class,
                targetId: $record->id,
                payload: [
                    'amount' => (float) $record->amount,
                    'method' => $record->method?->value ?? (string) $record->method,
                    'account_number' => $record->account_number,
                    'gateway_reference' => $gatewayRef,
                    'note' => $note,
                ],
                request: $request
            );

            return $record->fresh();
        });

        if (! $completed) {
            return response()->json([
                'message' => 'Only pending or processing withdrawal requests can be settled.',
            ], 409);
        }

        return response()->json([
            'message' => 'Payout marked completed with manual transfer receipt.',
            'data' => new WithdrawalRequestResource($completed),
        ]);
    }

    /**
     * POST /api/payouts/admin/batch/export
     * Locks selected/pending withdrawals into a named PROCESSING batch and returns RFC-safe CSV.
     */
    public function exportBatch(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['nullable', 'array', 'max:100'],
            'ids.*' => ['integer'],
            'method' => ['nullable', 'string', 'in:telebirr,cbe_birr,airtime'],
        ]);

        $ids = array_values(array_unique(array_map('intval', $validated['ids'] ?? [])));
        $method = $validated['method'] ?? null;

        $batchPayload = DB::transaction(function () use ($ids, $method, $request): ?array {
            $query = WithdrawalRequest::query()
                ->where('status', WithdrawalStatus::PENDING)
                ->when(! empty($ids), fn ($q) => $q->whereIn('id', $ids))
                ->when($method !== null, fn ($q) => $q->where('method', $method))
                ->orderBy('created_at', 'asc')
                ->orderBy('id', 'asc')
                ->limit(100)
                ->lockForUpdate();

            $records = $query->get();

            if ($records->isEmpty()) {
                return null;
            }

            $batchRef = 'BATCH-' . now()->format('Ymd-His') . '-' . Str::upper(Str::random(4));
            $totalAmount = 0.0;
            $rows = [];

            foreach ($records as $record) {
                $record->update([
                    'status' => WithdrawalStatus::PROCESSING,
                    'batch_reference' => $batchRef,
                ]);

                $methodValue = $record->method instanceof \BackedEnum ? $record->method->value : (string) $record->method;
                $totalAmount = round($totalAmount + (float) $record->amount, 2);

                $rows[] = [
                    $batchRef,
                    $record->id,
                    $record->reference,
                    $record->user_id,
                    $methodValue,
                    $record->account_number,
                    number_format((float) $record->amount, 2, '.', ''),
                    $record->created_at?->toIso8601String() ?? '',
                ];
            }

            AuditLogger::record(
                action: 'PAYOUT_BATCH_EXPORTED',
                targetType: WithdrawalRequest::class,
                targetId: $records->first()->id,
                payload: [
                    'batch_reference' => $batchRef,
                    'count' => $records->count(),
                    'total_amount' => $totalAmount,
                    'withdrawal_ids' => $records->pluck('id')->all(),
                ],
                request: $request
            );

            $csv = CsvSanitizer::encode(
                ['Batch Reference', 'Withdrawal ID', 'Reference', 'Viewer ID', 'Rail', 'Account Number', 'Amount ETB', 'Requested At'],
                $rows
            );

            return [
                'batch_reference' => $batchRef,
                'count' => $records->count(),
                'total_amount' => $totalAmount,
                'filename' => strtolower($batchRef) . '-payouts.csv',
                'csv_content' => $csv,
            ];
        });

        if ($batchPayload === null) {
            return response()->json([
                'message' => 'No pending payouts available for batch export.',
            ], 422);
        }

        return response()->json([
            'message' => "Locked {$batchPayload['count']} payout(s) into batch {$batchPayload['batch_reference']}.",
            'data' => $batchPayload,
        ]);
    }

    /**
     * POST /api/payouts/admin/batch/confirm
     * Completes every PROCESSING withdrawal belonging to an exported batch reference.
     */
    public function confirmBatch(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'batch_reference' => ['required', 'string', 'max:64'],
            'gateway_reference' => ['required', 'string', 'min:4', 'max:80'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $batchRef = trim((string) $validated['batch_reference']);
        $gatewayRefPrefix = trim((string) $validated['gateway_reference']);
        $note = isset($validated['note']) && trim((string) $validated['note']) !== ''
            ? trim((string) $validated['note'])
            : null;

        $summary = DB::transaction(function () use ($batchRef, $gatewayRefPrefix, $note, $request): ?array {
            $records = WithdrawalRequest::query()
                ->with('user')
                ->where('batch_reference', $batchRef)
                ->where('status', WithdrawalStatus::PROCESSING)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($records->isEmpty()) {
                return null;
            }

            $totalAmount = 0.0;
            foreach ($records as $record) {
                $rowRef = $gatewayRefPrefix . '#' . $record->id;
                $this->finalizeCompletedRecord($record, $rowRef, $note);
                $totalAmount = round($totalAmount + (float) $record->amount, 2);
            }

            AuditLogger::record(
                action: 'PAYOUT_BATCH_CONFIRMED',
                targetType: WithdrawalRequest::class,
                targetId: $records->first()->id,
                payload: [
                    'batch_reference' => $batchRef,
                    'gateway_reference' => $gatewayRefPrefix,
                    'completed_count' => $records->count(),
                    'total_amount' => $totalAmount,
                    'note' => $note,
                ],
                request: $request
            );

            return [
                'batch_reference' => $batchRef,
                'completed_count' => $records->count(),
                'total_amount' => $totalAmount,
            ];
        });

        if ($summary === null) {
            return response()->json([
                'message' => 'No processing payouts found for that batch reference.',
            ], 404);
        }

        return response()->json([
            'message' => "Confirmed {$summary['completed_count']} payout(s) in batch {$summary['batch_reference']}.",
            'data' => $summary,
        ]);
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
            $existing = WithdrawalRequest::query()->where('id', $id)->lockForUpdate()->firstOrFail();
            $allowedStatuses = $existing->batch_reference !== null
                ? [WithdrawalStatus::PENDING, WithdrawalStatus::PROCESSING]
                : [WithdrawalStatus::PENDING];

            $withdrawal = $refundAction->execute($id, $reason, $allowedStatuses);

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
                'message' => 'Only pending or batch-locked withdrawal requests can be rejected.',
            ], 400);
        }

        return response()->json([
            'message' => 'Withdrawal request rejected and funds refunded to user wallet.',
            'data' => new WithdrawalRequestResource($rejected),
        ]);
    }

    private function finalizeCompletedRecord(WithdrawalRequest $record, string $gatewayRef, ?string $note): void
    {
        $record->update([
            'status' => WithdrawalStatus::COMPLETED,
            'gateway_reference' => $gatewayRef,
            'settlement_note' => $note,
            'processed_at' => now(),
        ]);

        $fresh = $record->fresh(['user']);

        DB::afterCommit(static function () use ($fresh): void {
            if (! $fresh) {
                return;
            }

            PayoutDisbursedEvent::dispatch($fresh);
            $methodValue = $fresh->method instanceof \BackedEnum ? $fresh->method->value : (string) $fresh->method;
            LifecycleNotifier::notifyIfEmailVerified(
                $fresh->user,
                PlatformEventNotification::payoutCompleted(
                    (string) $fresh->reference,
                    number_format((float) $fresh->amount, 2),
                    strtoupper($methodValue)
                )
            );
        });
    }
}
