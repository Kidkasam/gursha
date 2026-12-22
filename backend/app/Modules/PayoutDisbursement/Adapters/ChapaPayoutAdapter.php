<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Adapters;

use App\Modules\PayoutDisbursement\Contracts\PayoutGatewayInterface;
use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Shared\Enums\PayoutMethod;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class ChapaPayoutAdapter implements PayoutGatewayInterface
{
    public function disburse(string $account, Money $amount, string $reference): GatewayPayoutResponseDTO
    {
        return $this->disburseWithContext($account, $amount, $reference);
    }

    public function disburseWithContext(
        string $account,
        Money $amount,
        string $reference,
        ?PayoutMethod $method = null,
        ?string $accountName = null
    ): GatewayPayoutResponseDTO {
        $secretKey = (string) config('services.chapa.secret_key', '');
        $baseUrl = rtrim((string) config('services.chapa.base_url', 'https://api.chapa.co/v1'), '/');

        // Fallback to local stub only when no Chapa key is configured or inside automated tests.
        if ($this->shouldUseMock($secretKey)) {
            Log::info("DEV CHAPA DISBURSE: Account [{$account}], Amount [{$amount->amount} ETB], Ref [{$reference}]");

            return GatewayPayoutResponseDTO::success('chapa_dev_' . bin2hex(random_bytes(6)));
        }

        $targetMethod = $method ?? PayoutMethod::CBE_BIRR;
        $bankCode = $this->resolveBankCode($secretKey, $baseUrl, $targetMethod);

        if ($bankCode === null || $bankCode === '') {
            return GatewayPayoutResponseDTO::failed(
                "Unable to resolve Chapa bank_code for [{$targetMethod->value}]. Check CHAPA_*_BANK_CODE or /v1/banks."
            );
        }

        $payload = [
            'account_number' => $account,
            'account_name' => $accountName ?: 'Gursha Viewer',
            'amount' => (string) $amount->amount,
            'currency' => 'ETB',
            'reference' => $reference,
            'bank_code' => $bankCode,
        ];

        // Chapa Test Mode supports explicit transfer outcome simulation via optional `status`.
        if (str_starts_with($secretKey, 'CHASECK_TEST-') || str_starts_with($secretKey, 'CHAPA_TEST_')) {
            $payload['status'] = (string) config('services.chapa.test_transfer_status', 'success');
        }

        try {
            $response = $this->chapaHttp($secretKey)->post("{$baseUrl}/transfers", $payload);

            if ($response->successful()) {
                $body = $response->json();
                $gatewayRef = $body['data']['reference'] ?? $body['data']['id'] ?? $body['data'] ?? $reference;

                return GatewayPayoutResponseDTO::success(is_scalar($gatewayRef) ? (string) $gatewayRef : $reference);
            }

            $status = $response->status();
            $rawMsg = $response->json('message');
            $errorMessage = is_array($rawMsg) ? (string) json_encode($rawMsg) : ($rawMsg ?: "Chapa API error (HTTP {$status})");
            Log::error("Chapa Payout Failed [{$reference}] (HTTP {$status}): {$errorMessage}");

            if ($status >= 500 || in_array($status, [408, 429], true)) {
                return GatewayPayoutResponseDTO::indeterminate((string) $errorMessage);
            }

            return GatewayPayoutResponseDTO::failed((string) $errorMessage);
        } catch (Throwable $e) {
            Log::error("Chapa Payout Exception [{$reference}]: " . $e->getMessage());

            return GatewayPayoutResponseDTO::indeterminate('Chapa gateway timeout or connection error: ' . $e->getMessage());
        }
    }

    private function resolveBankCode(string $secretKey, string $baseUrl, PayoutMethod $method): ?string
    {
        $configured = match ($method) {
            PayoutMethod::TELEBIRR => config('services.chapa.telebirr_bank_code'),
            default => config('services.chapa.cbe_bank_code'),
        };

        if (! empty($configured)) {
            return (string) $configured;
        }

        $cacheKey = 'chapa_banks_list_' . sha1($baseUrl . '|' . substr($secretKey, 0, 12));
        $banks = Cache::remember($cacheKey, now()->addHours(12), function () use ($secretKey, $baseUrl): array {
            try {
                $res = $this->chapaHttp($secretKey)->get("{$baseUrl}/banks");

                return $res->successful() && is_array($res->json('data')) ? $res->json('data') : [];
            } catch (Throwable $e) {
                Log::warning('Failed fetching Chapa banks list: ' . $e->getMessage());

                return [];
            }
        });

        $needles = match ($method) {
            PayoutMethod::TELEBIRR => ['telebirr'],
            default => ['cbe birr', 'cbebirr', 'commercial bank of ethiopia', 'cbe'],
        };

        foreach ($needles as $needle) {
            foreach ($banks as $bank) {
                $haystack = strtolower((string) ($bank['name'] ?? '') . ' ' . (string) ($bank['slug'] ?? ''));
                if ($haystack !== '' && str_contains($haystack, $needle) && ! empty($bank['id'])) {
                    return (string) $bank['id'];
                }
            }
        }

        // Chapa Global test sandbox exposes a single placeholder test bank ("Link"); allow it only in test mode.
        if (
            str_contains(strtolower($baseUrl), 'chapa.global')
            && str_starts_with($secretKey, 'CHAPA_TEST_')
            && ! empty($banks[0]['id'])
        ) {
            return (string) $banks[0]['id'];
        }

        return null;
    }

    private function shouldUseMock(string $secretKey): bool
    {
        if (trim($secretKey) === '') {
            return true;
        }

        return app()->runningUnitTests() && ! config('services.chapa.force_http_in_tests', false);
    }

    private function chapaHttp(string $secretKey): PendingRequest
    {
        $options = [
            'force_ip_resolve' => 'v4',
            'connect_timeout' => 10,
        ];

        if (defined('CURLOPT_IPRESOLVE') && defined('CURL_IPRESOLVE_V4')) {
            $options['curl'] = [
                CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,
                CURLOPT_CONNECTTIMEOUT => 10,
            ];
        }

        return Http::timeout(25)
            ->withOptions($options)
            ->withHeaders([
                'Authorization' => "Bearer {$secretKey}",
                'Content-Type' => 'application/json',
            ]);
    }
}
