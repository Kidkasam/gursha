<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Shared\ValueObjects\Money;

class BulkAirtimeAdapter implements PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount): bool
    {
        // TODO: Integrate Ethio Telecom bulk airtime gateway
        return true;
    }
}
