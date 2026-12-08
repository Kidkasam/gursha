<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class SantimPayAdapter implements PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount, string $reference): GatewayPayoutResponseDTO
    {
        $token       = config('services.santimpay.token');
        $merchantId  = config('services.santimpay.merchant_id');
        $baseUrl     = config('services.santimpay.base_url', 'https://services.santimpay.com/api/v1');

        if (empty($token) || app()->environment('local', 'testing')) {
            Log::info("DEV SANTIMPAY DISBURSE: Account [{$account}], Amount [{$amount->amount} ETB], Ref [{$reference}]");
            return GatewayPayoutResponseDTO::success('santim_dev_' . bin2hex(random_bytes(6)));
        }

        try {
            $response = Http::timeout(25)
                ->withHeaders([
                    'Authorization' => "Bearer {$token}",
                    'Content-Type'  => 'application/json',
                ])
                ->post("{$baseUrl}/gateway/b2c", [
                    'merchantId'    => $merchantId,
                    'accountNumber' => $account,
                    'amount'        => $amount->amount,
                    'currency'      => 'ETB',
                    'txnReference'  => $reference,
                    'notifyUrl'     => route('api.payouts.webhooks', ['gateway' => 'santimpay']),
                ]);

            if ($response->successful()) {
                $body = $response->json();
                $gatewayRef = $body['transactionId'] ?? $body['data']['id'] ?? $reference;

                return GatewayPayoutResponseDTO::success((string) $gatewayRef);
            }

            $errorMessage = $response->json('message') ?? "SantimPay API error (HTTP {$response->status()})";
            Log::error("SantimPay Payout Failed [{$reference}]: {$errorMessage}");

            return GatewayPayoutResponseDTO::failure($errorMessage);
        } catch (Throwable $e) {
            Log::error("SantimPay Payout Exception [{$reference}]: " . $e->getMessage());
            return GatewayPayoutResponseDTO::failure('SantimPay gateway connection error: ' . $e->getMessage());
        }
    }
}
