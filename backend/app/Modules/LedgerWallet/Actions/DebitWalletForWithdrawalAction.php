<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Actions;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\LedgerWallet\Events\WalletBalanceUpdatedEvent;
use App\Modules\LedgerWallet\Exceptions\DuplicateLedgerReferenceException;
use App\Modules\LedgerWallet\Exceptions\InsufficientFundsException;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class DebitWalletForWithdrawalAction
{
    public function __construct(
        protected CalculateAvailableBalanceAction $calculateBalance
    ) {}

    public function execute(int $userId, Money $amount, string $reference): WalletLedger
    {
        if (! $amount->isPositive()) {
            throw new InvalidArgumentException('Debit amount must be greater than zero.');
        }

        return DB::transaction(function () use ($userId, $amount, $reference): WalletLedger {
            User::query()->where('id', $userId)->lockForUpdate()->firstOrFail();

            if (WalletLedger::query()->where('reference', $reference)->exists()) {
                throw new DuplicateLedgerReferenceException("Ledger entry [{$reference}] has already been recorded.");
            }

            $currentBalance = $this->calculateBalance->execute($userId)->availableBalance;

            if ($currentBalance->isLessThan($amount)) {
                throw new InsufficientFundsException('Insufficient funds in wallet for this withdrawal.');
            }

            $balanceAfter = $currentBalance->subtract($amount);

            $ledger = WalletLedger::create([
                'user_id' => $userId,
                'amount' => $amount->toDecimal(),
                'type' => LedgerEntryType::DEBIT_WITHDRAWAL,
                'reference' => $reference,
                'balance_after' => $balanceAfter->toDecimal(),
            ]);

            WalletBalanceUpdatedEvent::dispatch($ledger);

            return $ledger;
        });
    }
}
