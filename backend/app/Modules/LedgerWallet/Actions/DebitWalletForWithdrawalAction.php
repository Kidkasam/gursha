<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Actions;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\LedgerWallet\Events\WalletBalanceUpdatedEvent;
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
        return DB::transaction(function () use ($userId, $amount, $reference) {
            User::query()->where('id', $userId)->lockForUpdate()->first();

            $currentBalance = $this->calculateBalance->execute($userId)->availableBalance->amount;

            if ($currentBalance < $amount->amount) {
                throw new InvalidArgumentException('Insufficient funds in wallet for this withdrawal.');
            }

            $balanceAfter = $currentBalance - $amount->amount;

            $ledger = WalletLedger::create([
                'user_id' => $userId,
                'amount' => $amount->amount,
                'type' => LedgerEntryType::DEBIT_WITHDRAWAL,
                'reference' => $reference,
                'balance_after' => $balanceAfter,
            ]);

            WalletBalanceUpdatedEvent::dispatch($ledger);

            return $ledger;
        });
    }
}
