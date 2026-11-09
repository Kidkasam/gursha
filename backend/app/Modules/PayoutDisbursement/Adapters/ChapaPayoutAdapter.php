<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class ChapaPayoutAdapter implements PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount, string $reference): GatewayPayoutResponseDTO
    {
        $secretKey = config('services.chapa.secret_key');
        $baseUrl   = config('services.chapa.base_url', 'https://api.chapa.co/v1');

        // Development/Test fallback when live API secret key is not configured
        if (empty($secretKey) || app()->environment('local', 'testing')) {
            Log::info("DEV CHAPA DISBURSE: Account [{$account}], Amount [{$amount->amount} ETB], Ref [{$reference}]");
            return GatewayPayoutResponseDTO::success('chapa_dev_' . bin2hex(random_bytes(6)));
        }

        try {
            $response = Http::timeout(25)
                ->withHeaders([
                    'Authorization' => "Bearer {$secretKey}",
                    'Content-Type'  => 'application/json',
                ])
                ->post("{$baseUrl}/transfers", [
                    'account_number' => $account,
                    'amount'         => (string) $amount->amount,
                    'currency'       => 'ETB',
                    'reference'      => $reference,
                ]);

            if ($response->successful()) {
                $body = $response->json();
                $gatewayRef = $body['data']['id'] ?? $body['data']['reference'] ?? $reference;

                return GatewayPayoutResponseDTO::success((string) $gatewayRef);
            }

            $errorMessage = $response->json('message') ?? "Chapa API error (HTTP {$response->status()})";
            Log::error("Chapa Payout Failed [{$reference}]: {$errorMessage}");

            return GatewayPayoutResponseDTO::failure($errorMessage);
        } catch (Throwable $e) {
            Log::error("Chapa Payout Exception [{$reference}]: " . $e->getMessage());
            return GatewayPayoutResponseDTO::failure('Chapa gateway timeout or connection error: ' . $e->getMessage());
        }
    }
}
