<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Services\ChapaCheckoutService;
use App\Shared\Enums\CampaignStatus;
use App\Shared\ValueObjects\Money;
use InvalidArgumentException;

class TopUpCampaignBudgetAction
{
    public function __construct(
        protected ChapaCheckoutService $checkoutService
    ) {}

    public function execute(
        int $campaignId,
        Money $amount,
        ?int $advertiserId = null,
        string $paymentMethod = 'chapa',
        ?string $bankReference = null,
        ?string $proofNote = null
    ): array {
        $query = Campaign::query()->where('id', $campaignId);

        if ($advertiserId !== null) {
            $query->where('advertiser_id', $advertiserId);
        }

        $campaign = $query->firstOrFail();

        if ($campaign->status === CampaignStatus::COMPLETED) {
            throw new InvalidArgumentException('Cannot top up a closed or completed campaign.');
        }

        $advertiser = User::findOrFail($campaign->advertiser_id);

        $deposit = strtolower(trim($paymentMethod)) === 'manual_bank'
            ? $this->checkoutService->initializeManualBankDeposit(
                $campaign,
                $advertiser,
                $amount,
                (string) ($bankReference ?? ''),
                $proofNote
            )
            : $this->checkoutService->initializeDeposit($campaign, $advertiser, $amount);

        return [
            'campaign' => $campaign,
            'deposit' => $deposit,
            'checkout_url' => $deposit->checkout_url,
        ];
    }
}
