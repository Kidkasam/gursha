<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\DTOs;

use App\Shared\Enums\LedgerEntryType;
use App\Shared\ValueObjects\Money;

final readonly class LedgerTransactionDTO
{
    public function __construct(
        public int $userId,
        public Money $amount,
        public LedgerEntryType $type,
        public string $reference
    ) {}
}
