<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Shared\ValueObjects\Money;

class ChapaPayoutAdapter implements PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount): bool
    {
        // TODO: Integrate Chapa payout API
        return true;
    }
}
