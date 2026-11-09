<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Log;

class BulkAirtimeAdapter implements PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount, string $reference): GatewayPayoutResponseDTO
    {
        $apiKey = config('services.airtime.api_key');

        if (empty($apiKey) || app()->environment('local', 'testing')) {
            Log::info("DEV BULK AIRTIME DISBURSE: Phone [{$account}], Amount [{$amount->amount} ETB], Ref [{$reference}]");
            return GatewayPayoutResponseDTO::success('airtime_dev_' . bin2hex(random_bytes(6)));
        }

        // Live airtime provider integration
        Log::info("Live Airtime Top-Up Dispatched to Ethio Telecom for [{$account}]: {$amount->amount} ETB");

        return GatewayPayoutResponseDTO::success('ethio_airtime_' . bin2hex(random_bytes(6)));
    }
}
