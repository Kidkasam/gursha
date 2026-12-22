<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Support\Facades\Log;
use Throwable;

class ProcessDailyPayoutBatchAction
{
    public function __construct(
        protected DisburseTelebirrPayoutAction $telebirrAction,
        protected DisburseCbeBirrPayoutAction $cbeAction,
        protected DisburseAirtimePayoutAction $airtimeAction,
        protected RefundRejectedWithdrawalAction $refundAction
    ) {}

    /**
     * Process a batch of pending withdrawal requests.
     *
     * @param  int  $limit  Maximum number of requests to process in this run
     * @return array Summary of batch execution
     */
    public function execute(int $limit = 50): array
    {
        $pending = WithdrawalRequest::query()
            ->where('status', WithdrawalStatus::PENDING)
            ->orderBy('created_at', 'asc')
            ->limit($limit)
            ->get();

        $stats = [
            'total' => $pending->count(),
            'disbursed' => 0,
            'rejected' => 0,
            'held' => 0,
            'retried' => 0,
        ];

        foreach ($pending as $request) {
            $locked = WithdrawalRequest::query()
                ->where('id', $request->id)
                ->where('status', WithdrawalStatus::PENDING)
                ->update(['status' => WithdrawalStatus::PROCESSING]);

            if (! $locked) {
                continue;
            }

            $request->refresh();
            $request->loadMissing('user');

            try {
                $outcome = match ($request->method) {
                    PayoutMethod::TELEBIRR => $this->telebirrAction->executeOutcome($request),
                    PayoutMethod::CBE_BIRR => $this->cbeAction->executeOutcome($request),
                    PayoutMethod::AIRTIME => $this->airtimeAction->executeOutcome($request),
                };

                if ($outcome->isSuccessful) {
                    $stats['disbursed']++;
                } elseif ($outcome->isIndeterminate) {
                    Log::warning("Payout batch request #{$request->id} held in PROCESSING for reconciliation: " . ($outcome->errorMessage ?? 'indeterminate failure'));
                    $stats['held']++;
                } else {
                    $this->refundAction->execute(
                        $request->id,
                        $outcome->errorMessage ?? $request->fresh()?->failure_reason ?? 'Gateway rejected payout.'
                    );
                    $stats['rejected']++;
                }
            } catch (Throwable $e) {
                // Keep PROCESSING intact so reconcile can inspect the gateway without double-paying or auto-refunding.
                Log::error("Payout batch error on request #{$request->id} (held for reconciliation): " . $e->getMessage());

                $request->update([
                    'failure_reason' => 'Indeterminate processing error (held for reconciliation): ' . $e->getMessage(),
                ]);

                $stats['held']++;
            }
        }

        return $stats;
    }
}
