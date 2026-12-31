<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Services;

use App\Modules\AuthIdentity\Support\PhoneNumberNormalizer;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class VerifyEtReceiptService
{
    private const BANK_MAP = [
        'cbe' => 'cbe',
        'telebirr' => 'telebirr',
        'dashen' => 'dashen',
        'awash' => 'awash',
        'abyssinia' => 'boa',
        'boa' => 'boa',
        'cbebirr' => 'cbebirr',
        'mpesa' => 'mpesa',
    ];

    private const SETTLED_STATUSES = [
        'success',
        'completed',
        'verified',
        'paid',
        'settled',
    ];

    public function isConfigured(): bool
    {
        return (bool) config('services.verify_et.enabled', false)
            && trim((string) config('services.verify_et.api_key', '')) !== '';
    }

    /**
     * Verify an Ethiopian bank or Telebirr receipt reference via Verify.ET.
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

        $baseRoot = $this->resolveBaseRoot((string) config('services.verify_et.base_url', 'https://verify.et'));
        $timeout = max(10, (int) config('services.verify_et.timeout', 20));
        $expectedAccountRaw = trim((string) config('services.verify_et.expected_account', ''));
        $mappedBank = $this->mapBank($provider);
        $waitMs = $mappedBank === 'telebirr' ? 8000 : 5000;
        $payload = $this->buildRequestPayload($bankReference, $mappedBank, $expectedAccountRaw);

        try {
            $response = $this->httpClient($apiKey, $timeout, Str::uuid()->toString())
                ->post("{$baseRoot}/api/verify?waitMs={$waitMs}", $payload);

            if ($response->status() === 202) {
                $response = $this->pollQueuedVerification($baseRoot, $apiKey, $timeout, (array) $response->json());
                if ($response === null) {
                    return [
                        'verified' => false,
                        'status' => 'pending_manual',
                        'message' => 'Receipt verification is still processing on verify.et; queued for admin review.',
                        'settled_amount' => null,
                    ];
                }
            }

            if (! $response->successful()) {
                return [
                    'verified' => false,
                    'status' => 'unverified',
                    'message' => (string) ($response->json('message') ?: "verify.et rejected receipt lookup (HTTP {$response->status()})."),
                    'settled_amount' => null,
                ];
            }

            return $this->evaluateVerificationBody((array) $response->json(), $expectedAmount, $expectedAccountRaw);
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

    private function resolveBaseRoot(string $configuredUrl): string
    {
        $trimmed = rtrim(trim($configuredUrl), '/');
        if ($trimmed === '') {
            return 'https://verify.et';
        }

        if (str_ends_with($trimmed, '/api/v1')) {
            return substr($trimmed, 0, -7);
        }

        if (str_ends_with($trimmed, '/api')) {
            return substr($trimmed, 0, -4);
        }

        return $trimmed;
    }

    private function mapBank(string $provider): ?string
    {
        $key = strtolower(trim($provider));

        return self::BANK_MAP[$key] ?? null;
    }

    /**
     * @return array<string, string>
     */
    private function buildRequestPayload(string $bankReference, ?string $mappedBank, string $expectedAccountRaw): array
    {
        $reference = CampaignDeposit::canonicalizeBankReference($bankReference);
        $payload = [
            'reference' => $reference,
        ];

        if ($mappedBank !== null) {
            $payload['bank'] = $mappedBank;
        }

        $expectedAccounts = $this->parseExpectedAccounts($expectedAccountRaw);
        if (count($expectedAccounts) === 1) {
            $payload['settlementAccount'] = $expectedAccounts[0];
        }

        // Legacy CBE FT references require receiver account digits alongside the reference.
        if ($mappedBank === 'cbe' && str_starts_with(strtoupper($reference), 'FT')) {
            $cbeAccount = $this->findCbeAccountCandidate($expectedAccounts);
            if ($cbeAccount !== null) {
                if (strlen($cbeAccount) >= 13) {
                    $payload['accountNumber'] = $cbeAccount;
                } else {
                    $payload['accountSuffix'] = substr($cbeAccount, -8);
                }
            }
        }

        return $payload;
    }

    private function httpClient(string $apiKey, int $timeout, ?string $idempotencyKey = null): PendingRequest
    {
        $headers = [
            'x-api-key' => $apiKey,
        ];

        if ($idempotencyKey !== null && $idempotencyKey !== '') {
            $headers['Idempotency-Key'] = $idempotencyKey;
        }

        return Http::timeout($timeout)
            ->acceptJson()
            ->withHeaders($headers);
    }

    /**
     * @param  array<string, mixed>  $queuedBody
     */
    private function pollQueuedVerification(string $baseRoot, string $apiKey, int $timeout, array $queuedBody): ?Response
    {
        $links = is_array($queuedBody['links'] ?? null) ? $queuedBody['links'] : [];
        $statusPath = (string) ($links['statusUrl'] ?? $queuedBody['statusUrl'] ?? '');
        $requestId = trim((string) ($queuedBody['requestId'] ?? ($queuedBody['verification']['requestId'] ?? '')));

        if ($statusPath === '' && $requestId !== '') {
            $statusPath = "/api/verify/{$requestId}";
        }

        if ($statusPath === '' || str_starts_with($statusPath, '//')) {
            return null;
        }

        if (str_starts_with($statusPath, 'http://') || str_starts_with($statusPath, 'https://')) {
            $baseParts = parse_url($baseRoot);
            $statusParts = parse_url($statusPath);

            if ($baseParts === false || $statusParts === false) {
                return null;
            }

            $baseScheme = strtolower((string) ($baseParts['scheme'] ?? 'https'));
            $statusScheme = strtolower((string) ($statusParts['scheme'] ?? ''));
            $baseHost = strtolower((string) ($baseParts['host'] ?? ''));
            $statusHost = strtolower((string) ($statusParts['host'] ?? ''));
            $basePort = (int) ($baseParts['port'] ?? ($baseScheme === 'http' ? 80 : 443));
            $statusPort = (int) ($statusParts['port'] ?? ($statusScheme === 'http' ? 80 : 443));

            if ($statusScheme !== $baseScheme || $statusHost === '' || $statusHost !== $baseHost || $statusPort !== $basePort) {
                Log::warning('Blocked off-origin verify.et statusUrl to protect API credentials.', [
                    'status_url_host' => $statusHost,
                    'expected_host' => $baseHost,
                ]);

                return null;
            }

            $statusUrl = $statusPath;
        } else {
            $statusUrl = $baseRoot . '/' . ltrim($statusPath, '/');
        }

        for ($attempt = 0; $attempt < 2; $attempt++) {
            $pollAfterMs = max(0, min(1500, (int) ($links['pollAfterMs'] ?? 1000)));
            if ($pollAfterMs > 0) {
                usleep($pollAfterMs * 1000);
            }

            $pollResponse = $this->httpClient($apiKey, $timeout)->get($statusUrl);
            if (! $pollResponse->successful()) {
                return $pollResponse;
            }

            $pollBody = (array) $pollResponse->json();
            $tx = $this->extractTransaction($pollBody);
            $verification = is_array($pollBody['verification'] ?? null) ? $pollBody['verification'] : [];
            $processing = strtolower((string) ($tx['processingStatus'] ?? $verification['processingStatus'] ?? ''));

            if (! in_array($processing, ['queued', 'running', 'pending'], true)) {
                return $pollResponse;
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array{verified: bool, status: string, message: string, settled_amount: float|null, settled_reference?: string|null}
     */
    private function evaluateVerificationBody(array $body, Money $expectedAmount, string $expectedAccountRaw): array
    {
        $tx = $this->extractTransaction($body);
        $verification = is_array($body['verification'] ?? null) ? $body['verification'] : [];

        $processing = strtolower((string) ($tx['processingStatus'] ?? $verification['processingStatus'] ?? ''));
        if (in_array($processing, ['queued', 'running'], true)) {
            return [
                'verified' => false,
                'status' => 'pending_manual',
                'message' => 'Receipt verification is still running on verify.et; queued for admin review.',
                'settled_amount' => null,
            ];
        }

        $rawStatus = strtolower((string) ($tx['status'] ?? $verification['status'] ?? $body['status'] ?? ''));
        $verifiedFlag = $tx['verified'] ?? $verification['verified'] ?? null;

        $isSettled = ($verifiedFlag === true)
            || ($verifiedFlag === null && in_array($rawStatus, self::SETTLED_STATUSES, true));

        if (! $isSettled || $verifiedFlag === false) {
            $failureStatus = $rawStatus !== '' ? $rawStatus : ($processing !== '' ? $processing : 'pending');

            return [
                'verified' => false,
                'status' => $failureStatus,
                'message' => (string) ($body['message'] ?? 'Receipt reference is not confirmed as settled yet.'),
                'settled_amount' => null,
            ];
        }

        $rawCurrency = $tx['currency'] ?? $verification['currency'] ?? $body['currency'] ?? null;
        $currency = is_string($rawCurrency) ? strtoupper(trim($rawCurrency)) : '';

        if ($currency === '') {
            return [
                'verified' => false,
                'status' => 'pending_manual',
                'message' => 'verify.et response did not include a currency code; queued for admin review.',
                'settled_amount' => null,
                'settled_reference' => null,
            ];
        }

        if ($currency !== 'ETB') {
            return [
                'verified' => false,
                'status' => 'currency_mismatch',
                'message' => sprintf('Verified transfer currency [%s] does not match ETB.', $currency),
                'settled_amount' => null,
                'settled_reference' => null,
            ];
        }

        $rawAmount = $tx['amount'] ?? $tx['settled_amount'] ?? $tx['settledAmount'] ?? null;
        if ($rawAmount === null || ! is_numeric($rawAmount)) {
            return [
                'verified' => false,
                'status' => 'pending_manual',
                'message' => 'verify.et marked the check complete without a numeric amount; queued for admin review.',
                'settled_amount' => null,
            ];
        }

        $settledAmount = (float) $rawAmount;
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

        $expectedAccounts = $this->parseExpectedAccounts($expectedAccountRaw);
        if ($expectedAccounts === [] && app()->isProduction()) {
            Log::warning('verify.et expected receiver account is missing in production; refusing auto-verification.');

            return [
                'verified' => false,
                'status' => 'pending_manual',
                'message' => 'Automated verify.et destination account is not configured; queued for admin review.',
                'settled_amount' => null,
            ];
        }

        if ($expectedAccounts !== [] && ! $this->matchesExpectedAccount($tx, $expectedAccounts)) {
            return [
                'verified' => false,
                'status' => 'account_mismatch',
                'message' => 'Transfer destination account does not match Gursha escrow receiver account.',
                'settled_amount' => $settledAmount,
            ];
        }

        $rawSettledRef = $tx['reference']
            ?? $tx['transactionReference']
            ?? $tx['transaction_reference']
            ?? $tx['tx_ref']
            ?? $tx['receiptNumber']
            ?? $tx['receipt_number']
            ?? $tx['id']
            ?? null;
        $settledReference = is_scalar($rawSettledRef) && trim((string) $rawSettledRef) !== ''
            ? trim((string) $rawSettledRef)
            : null;

        return [
            'verified' => true,
            'status' => 'verified',
            'message' => 'Transfer receipt verified automatically via verify.et.',
            'settled_amount' => $settledAmount,
            'settled_reference' => $settledReference,
        ];
    }

    /**
     * Extract transaction details from Verify.ET's list (`data[0]`), object (`data`), or flat payload.
     *
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    private function extractTransaction(array $body): array
    {
        $data = $body['data'] ?? null;
        if (is_array($data)) {
            if (array_is_list($data)) {
                return is_array($data[0] ?? null) ? $data[0] : [];
            }

            return $data;
        }

        return $body;
    }

    /**
     * @return list<string>
     */
    private function parseExpectedAccounts(string $raw): array
    {
        if ($raw === '') {
            return [];
        }

        return array_values(array_filter(
            array_map(static fn (string $item): string => trim($item), explode(',', $raw)),
            static fn (string $item): bool => $item !== ''
        ));
    }

    /**
     * @param  list<string>  $expectedAccounts
     */
    private function findCbeAccountCandidate(array $expectedAccounts): ?string
    {
        foreach ($expectedAccounts as $account) {
            $digits = preg_replace('/\D+/', '', $account) ?? '';
            if (strlen($digits) >= 8 && str_starts_with($digits, '1')) {
                return $digits;
            }
        }

        foreach ($expectedAccounts as $account) {
            $digits = preg_replace('/\D+/', '', $account) ?? '';
            if (strlen($digits) >= 8) {
                return $digits;
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $tx
     * @param  list<string>  $expectedAccounts
     */
    private function matchesExpectedAccount(array $tx, array $expectedAccounts): bool
    {
        $matchBlock = $tx['settlementAccountMatch'] ?? $tx['settlementMatch'] ?? null;
        if (is_array($matchBlock) && array_key_exists('matched', $matchBlock)) {
            if ($matchBlock['matched'] !== true) {
                return false;
            }

            $matchedAccount = trim((string) ($matchBlock['matchedSettlementAccount'] ?? ''));
            if ($matchedAccount !== '') {
                return $this->matchesAnyExpected($matchedAccount, $expectedAccounts);
            }

            return true;
        }

        $receiver = trim((string) (
            $tx['receiverAccount']
            ?? $tx['receiver_account']
            ?? $tx['to_account']
            ?? ''
        ));

        if ($receiver === '') {
            return false;
        }

        return $this->matchesAnyExpected($receiver, $expectedAccounts);
    }

    /**
     * @param  list<string>  $expectedAccounts
     */
    private function matchesAnyExpected(string $actual, array $expectedAccounts): bool
    {
        foreach ($expectedAccounts as $expected) {
            if ($this->accountMatches($expected, $actual)) {
                return true;
            }
        }

        return false;
    }

    private function accountMatches(string $expected, string $actual): bool
    {
        $expectedNorm = $this->canonicalizeAccount($expected);
        $actualNorm = $this->canonicalizeAccount($actual);

        if ($expectedNorm !== '' && $actualNorm !== '' && hash_equals($expectedNorm, $actualNorm)) {
            return true;
        }

        // Verify.ET returns masked provider values such as `1****7441` or `2519****0897`.
        $actualMasked = strtoupper(preg_replace('/\s+/', '', trim($actual)) ?? '');
        if (! str_contains($actualMasked, '*')) {
            return false;
        }

        $parts = preg_split('/\*+/', $actualMasked);
        if (! is_array($parts) || count($parts) !== 2) {
            return false;
        }

        [$prefix, $suffix] = $parts;
        $isStrongMaskedMatch = ($prefix !== '' && strlen($suffix) >= 4)
            || ($prefix === '' && strlen($suffix) >= 6);
        if (! $isStrongMaskedMatch) {
            return false;
        }

        $candidates = array_values(array_unique(array_filter([
            strtoupper(preg_replace('/\s+/', '', trim($expected)) ?? ''),
            $expectedNorm,
            PhoneNumberNormalizer::isValidEthiopianLocal($expectedNorm)
                ? '251' . substr($expectedNorm, 1)
                : '',
        ])));

        foreach ($candidates as $candidate) {
            if (strlen($candidate) < strlen($prefix) + strlen($suffix)) {
                continue;
            }

            $prefixOk = $prefix === '' || str_starts_with($candidate, $prefix);
            $suffixOk = str_ends_with($candidate, $suffix);

            if ($prefixOk && $suffixOk) {
                return true;
            }
        }

        return false;
    }

    private function canonicalizeAccount(string $account): string
    {
        $clean = strtoupper(preg_replace('/\s+/', '', trim($account)) ?? '');
        $localPhone = PhoneNumberNormalizer::toLocal($clean);
        if (PhoneNumberNormalizer::isValidEthiopianLocal($localPhone)) {
            return $localPhone;
        }

        return $clean;
    }
}
