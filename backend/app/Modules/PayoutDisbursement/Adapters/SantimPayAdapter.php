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
        $token = config('services.santimpay.token');
        $merchantId = config('services.santimpay.merchant_id');
        $baseUrl = config('services.santimpay.base_url', 'https://services.santimpay.com/api/v1');

        if (empty($token) || app()->environment('local', 'testing')) {
            Log::info("DEV SANTIMPAY DISBURSE: Account [{$account}], Amount [{$amount->amount} ETB], Ref [{$reference}]");

            return GatewayPayoutResponseDTO::success('santim_dev_' . bin2hex(random_bytes(6)));
        }

        try {
            $response = Http::timeout(25)
                ->withHeaders([
                    'Authorization' => "Bearer {$token}",
                    'Content-Type' => 'application/json',
                ])
                ->post("{$baseUrl}/gateway/b2c", [
                    'merchantId' => $merchantId,
                    'accountNumber' => $account,
                    'amount' => $amount->amount,
                    'currency' => 'ETB',
                    'txnReference' => $reference,
                    'notifyUrl' => route('api.payouts.webhooks', ['gateway' => 'santimpay']),
                ]);

            if ($response->successful()) {
                $body = $response->json();
                $gatewayRef = $body['transactionId'] ?? $body['data']['id'] ?? $reference;

                return GatewayPayoutResponseDTO::success((string) $gatewayRef);
            }

            $status = $response->status();
            $errorMessage = $response->json('message') ?? "SantimPay API error (HTTP {$status})";
            Log::error("SantimPay Payout Failed [{$reference}] (HTTP {$status}): {$errorMessage}");

            if ($status >= 500 || in_array($status, [408, 429], true)) {
                return GatewayPayoutResponseDTO::indeterminate((string) $errorMessage);
            }

            return GatewayPayoutResponseDTO::failed((string) $errorMessage);
        } catch (Throwable $e) {
            Log::error("SantimPay Payout Exception [{$reference}]: " . $e->getMessage());

            return GatewayPayoutResponseDTO::indeterminate('SantimPay gateway connection error: ' . $e->getMessage());
        }
    }
}
