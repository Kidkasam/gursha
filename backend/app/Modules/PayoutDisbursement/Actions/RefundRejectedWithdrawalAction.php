<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Support\LifecycleNotifier;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Atomically transitions an eligible withdrawal request to REJECTED and records
 * a ledger reversal so repeated webhook/reconciliation calls cannot double-refund.
 */
class RefundRejectedWithdrawalAction
{
    public function __construct(
        protected WalletBalanceInterface $walletBalance
    ) {}

    /**
     * @param  list<WithdrawalStatus>  $allowedStatuses
     */
    public function execute(
        int $withdrawalId,
        string $reason,
        array $allowedStatuses = [WithdrawalStatus::PENDING, WithdrawalStatus::PROCESSING]
    ): ?WithdrawalRequest {
        return DB::transaction(function () use ($withdrawalId, $reason, $allowedStatuses): ?WithdrawalRequest {
            $withdrawal = WithdrawalRequest::query()
                ->where('id', $withdrawalId)
                ->lockForUpdate()
                ->firstOrFail();

            if (! in_array($withdrawal->status, $allowedStatuses, true)) {
                return null;
            }

            $withdrawal->update([
                'status' => WithdrawalStatus::REJECTED,
                'failure_reason' => $reason,
                'processed_at' => now(),
            ]);

            $refundReference = 'REF-' . $withdrawal->reference;
            $amount = Money::fromETB((float) $withdrawal->amount);

            if ($amount->isPositive()) {
                $reversed = $this->walletBalance->reverse($withdrawal->user_id, $amount, $refundReference);
                if (! $reversed) {
                    throw new RuntimeException("Failed to reverse ledger funds for withdrawal [{$withdrawal->reference}].");
                }
            }

            $user = $withdrawal->user;
            $reference = (string) $withdrawal->reference;
            $amountEtb = number_format((float) $withdrawal->amount, 2);

            DB::afterCommit(static function () use ($user, $reference, $amountEtb, $reason): void {
                LifecycleNotifier::notifyIfEmailVerified(
                    $user,
                    PlatformEventNotification::payoutRejected($reference, $amountEtb, $reason)
                );
            });

            return $withdrawal->fresh();
        });
    }
}
