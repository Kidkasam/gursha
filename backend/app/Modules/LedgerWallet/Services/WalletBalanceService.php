<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Services;

use App\Modules\LedgerWallet\Actions\CalculateAvailableBalanceAction;
use App\Modules\LedgerWallet\Actions\CreditWalletRewardAction;
use App\Modules\LedgerWallet\Actions\DebitWalletForWithdrawalAction;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Shared\ValueObjects\Money;
use Throwable;

class WalletBalanceService implements WalletBalanceInterface
{
    public function __construct(
        protected CalculateAvailableBalanceAction $calculateBalanceAction,
        protected CreditWalletRewardAction $creditRewardAction,
        protected DebitWalletForWithdrawalAction $debitWithdrawalAction
    ) {}

    public function getBalance(int $userId): Money
    {
        return $this->calculateBalanceAction->execute($userId)->availableBalance;
    }

    public function credit(int $userId, Money $amount, string $reference): bool
    {
        try {
            $this->creditRewardAction->execute($userId, $amount, $reference);
            return true;
        } catch (Throwable) {
            return false;
        }
    }

    public function debit(int $userId, Money $amount, string $reference): bool
    {
        try {
            $this->debitWithdrawalAction->execute($userId, $amount, $reference);
            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
