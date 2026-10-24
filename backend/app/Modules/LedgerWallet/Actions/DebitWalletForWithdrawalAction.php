<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Actions;

use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\ValueObjects\Money;

class DebitWalletForWithdrawalAction
{
    public function execute(int $userId, Money $amount, string $reference): WalletLedger
    {
        // TODO: Record debit entry with overdraft protection
        return new WalletLedger();
    }
}
