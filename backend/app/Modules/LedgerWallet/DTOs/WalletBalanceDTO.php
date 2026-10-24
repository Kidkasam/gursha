<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\DTOs;

use App\Shared\ValueObjects\Money;

final readonly class WalletBalanceDTO
{
    public function __construct(
        public Money $availableBalance,
        public Money $lockedBalance
    ) {}
}
