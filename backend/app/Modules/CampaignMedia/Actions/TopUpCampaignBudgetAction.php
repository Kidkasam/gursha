<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\ValueObjects\Money;
use App\Shared\Enums\CampaignStatus;

class TopUpCampaignBudgetAction
{
    public function execute(int $campaignId, Money $amount): Campaign
    {
        $campaign = Campaign::findorfail($campaignId);
        $campaign->budget += $amount->amount;
        $campaign->remaining_budget += $amount->amount;
        if ($campaign->status === CampaignStatus::COMPLETED || $campaign->status === CampaignStatus::DEPLETED) {
            $campaign->status = CampaignStatus::ACTIVE;
        }


        $campaign->save();
        return $campaign;
    }
}
