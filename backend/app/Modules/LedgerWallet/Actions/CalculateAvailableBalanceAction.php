<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Actions;

use App\Modules\LedgerWallet\DTOs\WalletBalanceDTO;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\ValueObjects\Money;

class CalculateAvailableBalanceAction
{
    public function execute(int $userId): WalletBalanceDTO
    {
        
        $netBalance = (float) WalletLedger::query()
            ->where('user_id', $userId)
            ->selectRaw("
                COALESCE(SUM(CASE 
                    WHEN type = ? THEN amount 
                    WHEN type = ? THEN -amount 
                    WHEN type = ? THEN amount 
                    ELSE 0 
                END), 0) as balance
            ", [
                LedgerEntryType::CREDIT_REWARD->value,
                LedgerEntryType::DEBIT_WITHDRAWAL->value,
                LedgerEntryType::REVERSAL->value,
            ])
            ->value('balance');

        $availableBalance = max(0.0, $netBalance);

        return new WalletBalanceDTO(
            availableBalance: Money::fromETB($availableBalance),
            lockedBalance: Money::fromETB(0.0)
        );
    }
}
