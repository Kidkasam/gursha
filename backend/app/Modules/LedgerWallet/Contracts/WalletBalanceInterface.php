<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Contracts;

use App\Shared\ValueObjects\Money;

interface WalletBalanceInterface
{
    public function getBalance(int $userId): Money;

    public function credit(int $userId, Money $amount, string $reference): bool;

    public function debit(int $userId, Money $amount, string $reference): bool;

    public function reverse(int $userId, Money $amount, string $reference): bool;
}
