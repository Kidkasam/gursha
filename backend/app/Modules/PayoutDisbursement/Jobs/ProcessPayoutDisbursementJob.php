<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Jobs;

use App\Modules\PayoutDisbursement\Actions\DisburseAirtimePayoutAction;
use App\Modules\PayoutDisbursement\Actions\DisburseCbeBirrPayoutAction;
use App\Modules\PayoutDisbursement\Actions\DisburseTelebirrPayoutAction;
use App\Modules\PayoutDisbursement\Actions\RefundRejectedWithdrawalAction;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class ProcessPayoutDisbursementJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public array $backoff = [10, 30, 60];

    public int $timeout = 60;

    public function __construct(
        public readonly int $withdrawalId
    ) {}

    public function handle(
        DisburseTelebirrPayoutAction $telebirrAction,
        DisburseCbeBirrPayoutAction $cbeAction,
        DisburseAirtimePayoutAction $airtimeAction,
        RefundRejectedWithdrawalAction $refundAction
    ): void {
        $withdrawal = WithdrawalRequest::find($this->withdrawalId);

        if (! $withdrawal || $withdrawal->status !== WithdrawalStatus::PROCESSING) {
            return;
        }

        try {
            $disbursed = match ($withdrawal->method) {
                PayoutMethod::TELEBIRR => $telebirrAction->execute($withdrawal),
                PayoutMethod::CBE_BIRR => $cbeAction->execute($withdrawal),
                PayoutMethod::AIRTIME => $airtimeAction->execute($withdrawal),
            };

            if (! $disbursed) {
                $refundAction->execute(
                    $withdrawal->id,
                    $withdrawal->fresh()?->failure_reason ?? 'Gateway rejected disbursement.'
                );
            }
        } catch (Throwable $e) {
            Log::error("Payout job exception for withdrawal #{$withdrawal->id}: " . $e->getMessage());

            if ($this->attempts() >= $this->tries) {
                $refundAction->execute($withdrawal->id, 'Exhausted retry attempts: ' . $e->getMessage());
            } else {
                throw $e; // Trigger job retry with backoff
            }
        }
    }
}
