<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Contracts;

use App\Shared\ValueObjects\Money;

interface PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount): bool;
}
