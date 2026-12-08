<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Actions;

use App\Modules\LedgerWallet\DTOs\WalletBalanceDTO;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\ValueObjects\Money;

class CalculateAvailableBalanceAction
{
    public function execute(int $userId): WalletBalanceDTO
    {
        // 1. Calculate net ledger balance from finalized transactions
        $netBalance = (float) WalletLedger::query()
            ->where('user_id', $userId)
            ->selectRaw('
                COALESCE(SUM(CASE 
                    WHEN type = ? THEN amount 
                    WHEN type = ? THEN -amount 
                    WHEN type = ? THEN amount 
                    ELSE 0 
                END), 0) as balance
            ', [
                LedgerEntryType::CREDIT_REWARD->value,
                LedgerEntryType::DEBIT_WITHDRAWAL->value,
                LedgerEntryType::REVERSAL->value,
            ])
            ->value('balance');

        // 2. Calculate locked balance from in-flight pending or processing withdrawal requests
        $lockedAmount = (float) WithdrawalRequest::query()
            ->where('user_id', $userId)
            ->whereIn('status', [
                WithdrawalStatus::PENDING->value,
                WithdrawalStatus::PROCESSING->value,
            ])
            ->sum('amount');

        // Convert ledger/withdrawal SQL decimal totals into exact integer santim
        $netSantim = (int) round($netBalance * 100);
        $lockedSantim = max(0, (int) round($lockedAmount * 100));
        $availableSantim = max(0, $netSantim);

        return new WalletBalanceDTO(
            availableBalance: Money::fromSantim($availableSantim),
            lockedBalance: Money::fromSantim($lockedSantim)
        );
    }
}
