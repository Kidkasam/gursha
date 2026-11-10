<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Services\ChapaCheckoutService;
use App\Shared\ValueObjects\Money;

class TopUpCampaignBudgetAction
{
    public function __construct(
        protected ChapaCheckoutService $checkoutService
    ) {}

    public function execute(int $campaignId, Money $amount, ?int $advertiserId = null): array
    {
        $query = Campaign::query()->where('id', $campaignId);

        if ($advertiserId !== null) {
            $query->where('advertiser_id', $advertiserId);
        }

        $campaign = $query->firstOrFail();
        $advertiser = User::findOrFail($campaign->advertiser_id);

        // Initialize a payment session for this top-up
        $deposit = $this->checkoutService->initializeDeposit(
            $campaign,
            $advertiser,
            $amount
        );

        return [
            'campaign'     => $campaign,
            'deposit'      => $deposit,
            'checkout_url' => $deposit->checkout_url,
        ];
    }
}
