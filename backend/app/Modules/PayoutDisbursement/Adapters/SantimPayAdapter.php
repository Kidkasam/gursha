<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Shared\ValueObjects\Money;

class SantimPayAdapter implements PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount): bool
    {
        // TODO: Integrate SantimPay API
        return true;
    }
}
