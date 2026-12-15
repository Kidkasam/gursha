<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Services;

use App\Modules\LedgerWallet\Actions\CalculateAvailableBalanceAction;
use App\Modules\LedgerWallet\Actions\CreditWalletRewardAction;
use App\Modules\LedgerWallet\Actions\DebitWalletForWithdrawalAction;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\LedgerWallet\Exceptions\DuplicateLedgerReferenceException;
use App\Modules\LedgerWallet\Exceptions\InsufficientFundsException;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Log;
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
        return $this->recordCredit($userId, $amount, $reference, LedgerEntryType::CREDIT_REWARD);
    }

    public function reverse(int $userId, Money $amount, string $reference): bool
    {
        return $this->recordCredit($userId, $amount, $reference, LedgerEntryType::REVERSAL);
    }

    public function debit(int $userId, Money $amount, string $reference): bool
    {
        try {
            $this->debitWithdrawalAction->execute($userId, $amount, $reference);

            return true;
        } catch (InsufficientFundsException) {
            return false;
        } catch (DuplicateLedgerReferenceException $e) {
            Log::warning("Duplicate ledger debit suppressed [{$reference}]: " . $e->getMessage());

            return false;
        } catch (Throwable $e) {
            Log::error("Wallet debit system error for user #{$userId} [{$reference}]: " . $e->getMessage());
            throw $e;
        }
    }

    private function recordCredit(
        int $userId,
        Money $amount,
        string $reference,
        LedgerEntryType $type
    ): bool {
        try {
            $this->creditRewardAction->execute($userId, $amount, $reference, $type);

            return true;
        } catch (DuplicateLedgerReferenceException $e) {
            Log::warning("Duplicate ledger {$type->value} suppressed [{$reference}]: " . $e->getMessage());

            return false;
        } catch (Throwable $e) {
            Log::error("Wallet {$type->value} system error for user #{$userId} [{$reference}]: " . $e->getMessage());
            throw $e;
        }
    }
}
