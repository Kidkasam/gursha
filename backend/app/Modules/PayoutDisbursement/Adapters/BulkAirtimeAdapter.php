<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Shared\ValueObjects\Money;

class BulkAirtimeAdapter implements PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount, string $reference): GatewayPayoutResponseDTO
    {
        // TODO: Integrate Ethio Telecom bulk airtime gateway
        return GatewayPayoutResponseDTO::success('airtime_mock_' . bin2hex(random_bytes(6)));
    }
}
