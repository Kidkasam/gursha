<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Actions;

use App\Modules\LedgerWallet\DTOs\WalletBalanceDTO;
use App\Shared\ValueObjects\Money;

class CalculateAvailableBalanceAction
{
    public function execute(int $userId): WalletBalanceDTO
    {
        // TODO: Compute double-entry balance sum
        return new WalletBalanceDTO(Money::fromETB(0.0), Money::fromETB(0.0));
    }
}
