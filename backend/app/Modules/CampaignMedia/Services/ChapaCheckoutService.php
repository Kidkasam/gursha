<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Services;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class ChapaCheckoutService
{
    /**
     * Initialize a Chapa checkout session for a campaign deposit.
     *
     * @param Campaign $campaign The target campaign
     * @param User $advertiser The authenticated advertiser
     * @param Money $amount Deposit amount in ETB
     * @return CampaignDeposit The persisted deposit record containing the checkout URL
     */
    public function initializeDeposit(Campaign $campaign, User $advertiser, Money $amount): CampaignDeposit
    {
        $reference = 'CAMP-DEP-' . $campaign->id . '-' . Str::upper(Str::random(8));
        $secretKey = config('services.chapa.secret_key');
        $baseUrl   = config('services.chapa.base_url', 'https://api.chapa.co/v1');

        $callbackUrl = route('api.campaigns.webhooks.deposit', ['gateway' => 'chapa']);
        $returnUrl   = config('app.url') . "/advertiser?deposit=success&campaign_id={$campaign->id}&reference={$reference}";

        // Normalize phone to Ethiopian domestic 09... or 07...
        $phone = preg_replace('/[\s\-\(\)\+]/', '', trim((string) $advertiser->phone));
        if (str_starts_with($phone, '251')) {
            $phone = '0' . substr($phone, 3);
        }

        // Development / Sandbox fallback when live API secret key is missing
        if (empty($secretKey) || app()->environment('local', 'testing')) {
            $mockCheckoutUrl = config('app.url') . "/advertiser?mock_checkout=1&reference={$reference}&amount={$amount->amount}&campaign_id={$campaign->id}";
            Log::info("DEV CHAPA CHECKOUT INITIALIZED: Ref [{$reference}], Amount [{$amount->amount} ETB], Campaign [#{$campaign->id}]");

            return CampaignDeposit::create([
                'campaign_id'       => $campaign->id,
                'advertiser_id'     => $advertiser->id,
                'reference'         => $reference,
                'amount'            => $amount->amount,
                'gateway'           => 'chapa',
                'gateway_reference' => 'chapa_init_' . Str::random(12),
                'status'            => 'pending',
                'checkout_url'      => $mockCheckoutUrl,
            ]);
        }

        try {
            $response = Http::timeout(25)
                ->withHeaders([
                    'Authorization' => "Bearer {$secretKey}",
                    'Content-Type'  => 'application/json',
                ])
                ->post("{$baseUrl}/transaction/initialize", [
                    'amount'       => (string) $amount->amount,
                    'currency'     => 'ETB',
                    'phone_number' => $phone,
                    'first_name'   => $advertiser->name ?: 'Advertiser',
                    'tx_ref'       => $reference,
                    'callback_url' => $callbackUrl,
                    'return_url'   => $returnUrl,
                    'customization' => [
                        'title'       => "Fund Campaign #{$campaign->id}",
                        'description' => "Escrow deposit for '{$campaign->title}' ad campaign",
                    ],
                ]);

            if ($response->successful()) {
                $body = $response->json();
                $checkoutUrl = $body['data']['checkout_url'] ?? null;

                return CampaignDeposit::create([
                    'campaign_id'       => $campaign->id,
                    'advertiser_id'     => $advertiser->id,
                    'reference'         => $reference,
                    'amount'            => $amount->amount,
                    'gateway'           => 'chapa',
                    'gateway_reference' => $body['data']['id'] ?? $reference,
                    'status'            => 'pending',
                    'checkout_url'      => $checkoutUrl,
                ]);
            }

            $errorMessage = $response->json('message') ?? "Chapa checkout error (HTTP {$response->status()})";
            Log::error("Chapa Checkout Initialization Failed [{$reference}]: {$errorMessage}");

            throw new \RuntimeException($errorMessage);
        } catch (Throwable $e) {
            Log::error("Chapa Checkout Exception [{$reference}]: " . $e->getMessage());
            throw $e;
        }
    }
}
