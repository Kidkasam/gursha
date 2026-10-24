<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\ValueObjects\Money;

class TopUpCampaignBudgetAction
{
    public function execute(int $campaignId, Money $amount): Campaign
    {
        // TODO: Top up budget
        return new Campaign();
    }
}
