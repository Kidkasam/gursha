<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\DTOs;

use App\Shared\Enums\PayoutMethod;
use App\Shared\ValueObjects\Money;

final readonly class WithdrawalRequestDTO
{
    public function __construct(
        public int $userId,
        public Money $amount,
        public PayoutMethod $method,
        public string $accountNumber
    ) {}
}
