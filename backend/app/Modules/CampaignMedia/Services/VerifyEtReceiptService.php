<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Services;

use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class VerifyEtReceiptService
{
    public function isConfigured(): bool
    {
        return (bool) config('services.verify_et.enabled', false)
            && trim((string) config('services.verify_et.api_key', '')) !== '';
    }

    /**
     * Verify an Ethiopian bank or Telebirr receipt reference via verify.et.
     *
     * @return array{verified: bool, status: string, message: string, settled_amount: float|null}
     */
    public function verifyReceipt(string $bankReference, Money $expectedAmount, string $provider = 'cbe'): array
    {
        $apiKey = trim((string) config('services.verify_et.api_key', ''));
        if (! $this->isConfigured()) {
            return [
                'verified' => false,
                'status' => 'pending_manual',
                'message' => 'Automated verify.et verification is not configured; queued for admin review.',
                'settled_amount' => null,
            ];
        }

        $baseUrl = rtrim((string) config('services.verify_et.base_url', 'https://verify.et/api/v1'), '/');
        $timeout = max(5, (int) config('services.verify_et.timeout', 15));
        $expectedAccount = trim((string) config('services.verify_et.expected_account', ''));
        $normalizedProvider = in_array(strtolower(trim($provider)), ['cbe', 'telebirr', 'dashen', 'awash', 'abyssinia'], true)
            ? strtolower(trim($provider))
            : 'cbe';

        try {
            $response = Http::timeout($timeout)
                ->withToken($apiKey)
                ->acceptJson()
                ->post("{$baseUrl}/verify", [
                    'reference' => strtoupper(trim($bankReference)),
                    'provider' => $normalizedProvider,
                ]);

            if (! $response->successful()) {
                return [
                    'verified' => false,
                    'status' => 'unverified',
                    'message' => (string) ($response->json('message') ?: "verify.et rejected receipt lookup (HTTP {$response->status()})."),
                    'settled_amount' => null,
                ];
            }

            $data = $response->json('data');
            $payload = is_array($data) ? $data : $response->json();
            $rawStatus = strtolower((string) ($payload['status'] ?? $response->json('status') ?? ''));

            if (! in_array($rawStatus, ['success', 'completed', 'verified', 'paid', 'settled'], true)) {
                return [
                    'verified' => false,
                    'status' => $rawStatus !== '' ? $rawStatus : 'pending',
                    'message' => 'Receipt reference is not confirmed as settled yet.',
                    'settled_amount' => null,
                ];
            }

            $settledAmount = (float) ($payload['amount'] ?? $payload['settled_amount'] ?? $payload['settledAmount'] ?? 0);
            if ($settledAmount + 0.009 < $expectedAmount->toDecimal()) {
                return [
                    'verified' => false,
                    'status' => 'amount_mismatch',
                    'message' => sprintf(
                        'Verified transfer amount %.2f ETB is below required escrow deposit %.2f ETB.',
                        $settledAmount,
                        $expectedAmount->toDecimal()
                    ),
                    'settled_amount' => $settledAmount,
                ];
            }

            if ($expectedAccount !== '') {
                $receiver = trim((string) ($payload['receiver_account'] ?? $payload['receiverAccount'] ?? $payload['to_account'] ?? ''));
                if ($receiver === '' || ! hash_equals(strtoupper($expectedAccount), strtoupper($receiver))) {
                    return [
                        'verified' => false,
                        'status' => 'account_mismatch',
                        'message' => 'Transfer destination account does not match Gursha escrow receiver account.',
                        'settled_amount' => $settledAmount,
                    ];
                }
            }

            return [
                'verified' => true,
                'status' => 'verified',
                'message' => 'Transfer receipt verified automatically via verify.et.',
                'settled_amount' => $settledAmount,
            ];
        } catch (Throwable $e) {
            Log::warning("verify.et lookup failed for [{$bankReference}]: " . $e->getMessage());

            return [
                'verified' => false,
                'status' => 'pending_manual',
                'message' => 'Unable to reach verify.et right now; queued for admin review.',
                'settled_amount' => null,
            ];
        }
    }
}
