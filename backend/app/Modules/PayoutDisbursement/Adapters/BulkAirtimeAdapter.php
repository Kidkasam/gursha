<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class BulkAirtimeAdapter implements PayoutGatewayInterface
{
    /**
     * Disburse Ethio Telecom airtime to a recipient phone number via VAS gateway.
     *
     * @param  string  $account  Phone number (e.g., 0911223344 or +251911223344)
     * @param  Money  $amount  Airtime amount in ETB
     * @param  string  $reference  Unique withdrawal transaction reference
     */
    public function disburse(string $account, Money $amount, string $reference): GatewayPayoutResponseDTO
    {
        $driver = config('services.airtime.driver', 'afromessage');
        $token = config('services.airtime.afromessage_token') ?: config('services.sms.afromessage_token');
        $url = config('services.airtime.afromessage_url', 'https://api.afromessage.com/api/airtime');

        // Normalize phone number to international Ethiopian format: +2519...
        $intPhone = $this->toInternational($account);

        // In local/testing environment or if token is empty, execute local mock log
        if (empty($token) || app()->environment('local', 'testing') || $driver === 'mock') {
            Log::info("DEV BULK AIRTIME DISBURSE: Phone [{$intPhone}], Amount [{$amount->amount} ETB], Ref [{$reference}]");

            return GatewayPayoutResponseDTO::success('airtime_dev_' . bin2hex(random_bytes(6)));
        }

        try {
            $response = Http::timeout(25)
                ->withHeaders([
                    'Authorization' => "Bearer {$token}",
                    'Content-Type' => 'application/json',
                ])
                ->post($url, [
                    'to' => $intPhone,
                    'amount' => (int) round($amount->amount), // Airtime top-ups are integer ETB amounts
                    'reference' => $reference,
                ]);

            if ($response->successful()) {
                $body = $response->json();
                $gatewayRef = $body['data']['id'] ?? $body['data']['transaction_id'] ?? $body['transaction_id'] ?? $reference;

                Log::info("Live Airtime Dispatched to [{$intPhone}]: {$amount->amount} ETB (Gateway ID: {$gatewayRef})");

                return GatewayPayoutResponseDTO::success((string) $gatewayRef);
            }

            $status = $response->status();
            $errorMessage = $response->json('message') ?? "Airtime gateway error (HTTP {$status})";
            Log::error("Airtime Disbursement Failed [{$reference}] to [{$intPhone}] (HTTP {$status}): {$errorMessage}");

            if ($status >= 500 || in_array($status, [408, 429], true)) {
                return GatewayPayoutResponseDTO::indeterminate((string) $errorMessage);
            }

            return GatewayPayoutResponseDTO::failed((string) $errorMessage);
        } catch (Throwable $e) {
            Log::error("Airtime Disbursement Exception [{$reference}]: " . $e->getMessage());

            return GatewayPayoutResponseDTO::indeterminate('Airtime gateway timeout or connection error: ' . $e->getMessage());
        }
    }

    private function toInternational(string $phone): string
    {
        $clean = preg_replace('/[\s\-\(\)]+/', '', trim($phone));
        if (str_starts_with($clean, '0')) {
            return '+251' . substr($clean, 1);
        }
        if (str_starts_with($clean, '251')) {
            return '+' . $clean;
        }
        if (! str_starts_with($clean, '+')) {
            return '+251' . $clean;
        }

        return $clean;
    }
}
