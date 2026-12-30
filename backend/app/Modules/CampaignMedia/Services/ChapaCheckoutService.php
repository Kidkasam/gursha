<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Services;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Support\PhoneNumberNormalizer;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Enums\CampaignStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Database\QueryException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class ChapaCheckoutService
{
    public function initializeDeposit(Campaign $campaign, User $advertiser, Money $amount): CampaignDeposit
    {
        $reference = 'CAMP-DEP-' . $campaign->id . '-' . Str::upper(Str::random(8));
        $secretKey = (string) config('services.chapa.secret_key', '');
        $baseUrl = rtrim((string) config('services.chapa.base_url', 'https://api.chapa.co/v1'), '/');

        $callbackUrl = route('api.campaigns.webhooks.deposit', ['gateway' => 'chapa']);
        $frontendUrl = rtrim((string) config('services.chapa.frontend_url', config('app.url')), '/');
        $returnUrl = "{$frontendUrl}/advertiser?deposit=callback&campaign_id={$campaign->id}&reference={$reference}";

        $localPhone = PhoneNumberNormalizer::toLocal($advertiser->phone);

        // Fallback to local mock only when no Chapa key is configured or inside automated unit tests.
        if ($this->shouldUseMock($secretKey)) {
            $mockCheckoutUrl = "{$frontendUrl}/advertiser?mock_checkout=1&reference={$reference}&amount={$amount->amount}&campaign_id={$campaign->id}";
            Log::info("DEV CHAPA CHECKOUT INITIALIZED: Ref [{$reference}], Amount [{$amount->amount} ETB], Campaign [#{$campaign->id}]");

            return CampaignDeposit::create([
                'campaign_id' => $campaign->id,
                'advertiser_id' => $advertiser->id,
                'reference' => $reference,
                'amount' => $amount->amount,
                'gateway' => 'chapa',
                'gateway_reference' => 'chapa_init_' . Str::random(12),
                'status' => 'pending',
                'checkout_url' => $mockCheckoutUrl,
            ]);
        }

        $nameParts = preg_split('/\s+/', trim((string) ($advertiser->name ?: 'Gursha Advertiser')), 2);
        $firstName = $nameParts[0] ?: 'Gursha';
        $lastName = $nameParts[1] ?? 'Advertiser';

        $payload = [
            'amount' => (string) $amount->amount,
            'currency' => 'ETB',
            'email' => $advertiser->email ?: "advertiser-{$advertiser->id}@gursha.et",
            'first_name' => $firstName,
            'last_name' => $lastName,
            'tx_ref' => $reference,
            'customization' => [
                'title' => Str::limit("Fund Campaign #{$campaign->id}", 16, ''),
                'description' => "Escrow deposit for {$campaign->title}",
            ],
        ];

        // Chapa Global strictly enforces https:// on callback_url and return_url even in test mode;
        // omit non-HTTPS local URLs on localhost so hosted checkout initializes and verifies manually.
        $isGlobalChapa = str_contains(strtolower($baseUrl), 'chapa.global');
        if (! $isGlobalChapa || str_starts_with(strtolower($callbackUrl), 'https://')) {
            $payload['callback_url'] = $callbackUrl;
        }
        if (! $isGlobalChapa || str_starts_with(strtolower($returnUrl), 'https://')) {
            $payload['return_url'] = $returnUrl;
        }

        if (PhoneNumberNormalizer::isValidEthiopianLocal($localPhone)) {
            $payload['phone_number'] = $localPhone;
        }

        try {
            $response = $this->chapaHttp($secretKey)->post("{$baseUrl}/transaction/initialize", $payload);

            if ($response->successful() && ($response->json('status') === 'success' || ! empty($response->json('data.checkout_url')))) {
                $body = $response->json();
                $checkoutUrl = $body['data']['checkout_url'] ?? null;

                return CampaignDeposit::create([
                    'campaign_id' => $campaign->id,
                    'advertiser_id' => $advertiser->id,
                    'reference' => $reference,
                    'amount' => $amount->amount,
                    'gateway' => 'chapa',
                    'gateway_reference' => (string) ($body['data']['id'] ?? $reference),
                    'status' => 'pending',
                    'checkout_url' => $checkoutUrl,
                ]);
            }

            $errorMessage = $this->formatChapaError($response->json('message'), $response->status());
            Log::error("Chapa Checkout Initialization Failed [{$reference}]: {$errorMessage}");

            throw new \RuntimeException($errorMessage);
        } catch (Throwable $e) {
            Log::error("Chapa Checkout Exception [{$reference}]: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Record a manual bank or Telebirr transfer proof awaiting admin review.
     */
    public function initializeManualBankDeposit(
        Campaign $campaign,
        User $advertiser,
        Money $amount,
        string $bankReference,
        ?string $proofNote = null,
        ?string $bankProvider = null
    ): CampaignDeposit {
        $normalizedRef = strtoupper(trim($bankReference));
        $canonicalRef = CampaignDeposit::canonicalizeBankReference($normalizedRef);

        if ($normalizedRef === '' || preg_match('/^[A-Za-z0-9_-]{6,64}$/', $normalizedRef) !== 1 || strlen($canonicalRef) < 6) {
            throw new \InvalidArgumentException('A valid 6-64 character bank or Telebirr transaction reference is required.');
        }

        $duplicateExists = CampaignDeposit::query()
            ->where('gateway', 'manual_bank')
            ->where(function ($query) use ($canonicalRef, $normalizedRef): void {
                $query->where('canonical_gateway_reference', $canonicalRef)
                    ->orWhereRaw('LOWER(gateway_reference) = ?', [strtolower($normalizedRef)]);
            })
            ->exists();

        if ($duplicateExists) {
            throw new \InvalidArgumentException('This bank transaction reference has already been submitted.');
        }

        $reference = 'BANK-DEP-' . $campaign->id . '-' . Str::upper(Str::random(8));
        $cleanProvider = $bankProvider !== null && trim($bankProvider) !== '' ? strtolower(trim($bankProvider)) : null;

        try {
            return CampaignDeposit::create([
                'campaign_id' => $campaign->id,
                'advertiser_id' => $advertiser->id,
                'reference' => $reference,
                'amount' => $amount->amount,
                'gateway' => 'manual_bank',
                'bank_provider' => $cleanProvider,
                'gateway_reference' => $normalizedRef,
                'canonical_gateway_reference' => $canonicalRef,
                'status' => 'pending',
                'checkout_url' => null,
                'proof_note' => $proofNote !== null && trim($proofNote) !== '' ? trim($proofNote) : null,
            ]);
        } catch (QueryException $e) {
            $sqlState = (string) ($e->errorInfo[0] ?? $e->getCode());
            if (in_array($sqlState, ['23000', '23505'], true)) {
                throw new \InvalidArgumentException('This bank transaction reference has already been submitted.', 0, $e);
            }

            throw $e;
        }
    }

    /**
     * Actively verify a deposit against Chapa's /transaction/verify endpoint so both
     * localhost testing (without inbound webhooks) and return-URL callbacks stay consistent.
     *
     * @return array{verified: bool, already_completed: bool, status: string, message: string, campaign?: ?Campaign}
     */
    public function verifyDeposit(CampaignDeposit $deposit, FinalizeCampaignDepositAction $finalizer): array
    {
        if ($deposit->isCompleted()) {
            return [
                'verified' => true,
                'already_completed' => true,
                'status' => 'completed',
                'message' => 'Deposit already finalized.',
                'campaign' => $deposit->campaign,
            ];
        }

        $secretKey = (string) config('services.chapa.secret_key', '');
        $isMockUrl = str_contains((string) $deposit->checkout_url, 'mock_checkout=1');

        if (app()->isProduction() && $isMockUrl) {
            throw new \RuntimeException('Simulated deposit verification is disabled in production.');
        }

        if ($this->shouldUseMock($secretKey) || ($isMockUrl && ! app()->isProduction())) {
            $outcome = $finalizer->executeWithOutcome($deposit, $deposit->gateway_reference);
            $freshCampaign = $deposit->campaign()->first();

            if ($outcome === FinalizeCampaignDepositAction::OUTCOME_HELD_FOR_MANUAL_REFUND) {
                return [
                    'verified' => false,
                    'already_completed' => false,
                    'status' => 'closed',
                    'message' => 'Deposit settled after campaign closure and is held for manual refund/reassignment.',
                    'campaign' => $freshCampaign,
                ];
            }

            if ($outcome === FinalizeCampaignDepositAction::OUTCOME_FAILED_OR_CANCELLED) {
                return [
                    'verified' => false,
                    'already_completed' => false,
                    'status' => 'failed',
                    'message' => 'This deposit was rejected or cancelled and cannot be finalized.',
                    'campaign' => $freshCampaign,
                ];
            }

            if ($outcome === FinalizeCampaignDepositAction::OUTCOME_ALREADY_COMPLETED) {
                return [
                    'verified' => true,
                    'already_completed' => true,
                    'status' => 'completed',
                    'message' => 'Deposit already finalized.',
                    'campaign' => $freshCampaign,
                ];
            }

            $queuedForReview = $freshCampaign?->status === CampaignStatus::PENDING_REVIEW;

            return [
                'verified' => true,
                'already_completed' => false,
                'status' => 'completed',
                'message' => $queuedForReview
                    ? 'Simulated deposit verified. Campaign escrow funded and queued for admin review.'
                    : 'Simulated deposit verified and campaign activated.',
                'campaign' => $freshCampaign,
            ];
        }

        $baseUrl = rtrim((string) config('services.chapa.base_url', 'https://api.chapa.co/v1'), '/');
        $response = $this->chapaHttp($secretKey)->get("{$baseUrl}/transaction/verify/{$deposit->reference}");

        if (! $response->successful()) {
            return [
                'verified' => false,
                'already_completed' => false,
                'status' => 'pending',
                'message' => $this->formatChapaError($response->json('message'), $response->status()),
            ];
        }

        $data = $response->json('data') ?? [];
        $txStatus = strtolower((string) ($data['status'] ?? ''));
        $paidAmount = (float) ($data['amount'] ?? 0);
        $rawCurrency = $data['currency'] ?? null;
        $currency = is_string($rawCurrency) ? strtoupper(trim($rawCurrency)) : '';

        if ($txStatus === 'success' && $currency !== 'ETB') {
            return [
                'verified' => false,
                'already_completed' => false,
                'status' => 'currency_mismatch',
                'message' => 'Chapa verification rejected: paid currency did not match ETB.',
            ];
        }

        if ($txStatus !== 'success' || $paidAmount + 0.01 < (float) $deposit->amount) {
            return [
                'verified' => false,
                'already_completed' => false,
                'status' => $txStatus ?: 'pending',
                'message' => 'Payment is not completed on Chapa yet. Please finish checkout on Chapa first.',
            ];
        }

        $gatewayRef = (string) ($data['reference'] ?? $data['id'] ?? $deposit->gateway_reference);
        $outcome = $finalizer->executeWithOutcome($deposit, $gatewayRef);
        $freshCampaign = $deposit->campaign()->first();

        if ($outcome === FinalizeCampaignDepositAction::OUTCOME_HELD_FOR_MANUAL_REFUND) {
            return [
                'verified' => false,
                'already_completed' => false,
                'status' => 'closed',
                'message' => 'Chapa payment settled after campaign closure and is held for manual refund/reassignment.',
                'campaign' => $freshCampaign,
            ];
        }

        if ($outcome === FinalizeCampaignDepositAction::OUTCOME_FAILED_OR_CANCELLED) {
            return [
                'verified' => false,
                'already_completed' => false,
                'status' => 'failed',
                'message' => 'This deposit was rejected or cancelled and cannot be finalized.',
                'campaign' => $freshCampaign,
            ];
        }

        if ($outcome === FinalizeCampaignDepositAction::OUTCOME_ALREADY_COMPLETED) {
            return [
                'verified' => true,
                'already_completed' => true,
                'status' => 'completed',
                'message' => 'Deposit already finalized.',
                'campaign' => $freshCampaign,
            ];
        }

        $queuedForReview = $freshCampaign?->status === CampaignStatus::PENDING_REVIEW;

        Log::info("Campaign #{$deposit->campaign_id} verified directly via Chapa API ({$paidAmount} ETB, Ref: {$deposit->reference}).");

        return [
            'verified' => true,
            'already_completed' => false,
            'status' => 'completed',
            'message' => $queuedForReview
                ? 'Chapa payment verified. Campaign escrow funded and queued for admin review.'
                : 'Chapa payment verified and campaign budget activated.',
            'campaign' => $freshCampaign,
        ];
    }

    private function shouldUseMock(string $secretKey): bool
    {
        if (trim($secretKey) === '') {
            if (app()->isProduction()) {
                throw new \RuntimeException('CHAPA_SECRET_KEY must be configured in production.');
            }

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

    private function formatChapaError(mixed $message, int $status): string
    {
        if (is_array($message)) {
            return (string) json_encode($message);
        }

        return is_string($message) && $message !== '' ? $message : "Chapa API error (HTTP {$status})";
    }
}
