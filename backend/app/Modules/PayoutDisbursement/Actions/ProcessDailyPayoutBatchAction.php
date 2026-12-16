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

            try {
                $success = match ($request->method) {
                    PayoutMethod::TELEBIRR => $this->telebirrAction->execute($request),
                    PayoutMethod::CBE_BIRR => $this->cbeAction->execute($request),
                    PayoutMethod::AIRTIME => $this->airtimeAction->execute($request),
                };

                if ($success) {
                    $stats['disbursed']++;
                } else {
                    $this->refundAction->execute(
                        $request->id,
                        $request->fresh()?->failure_reason ?? 'Gateway rejected payout.'
                    );
                    $stats['rejected']++;
                }
            } catch (Throwable $e) {
                Log::error("Payout batch error on request #{$request->id}: " . $e->getMessage());

                $request->update([
                    'status' => WithdrawalStatus::PENDING,
                    'failure_reason' => 'Transient error: ' . $e->getMessage(),
                ]);

                $stats['retried']++;
            }
        }

        return $stats;
    }
}
