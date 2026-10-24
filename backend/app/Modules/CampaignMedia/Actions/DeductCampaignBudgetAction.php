<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\ValueObjects\Money;

class DeductCampaignBudgetAction
{
    public function execute(int $campaignId, Money $amount): bool
    {
        // TODO: Deduct CPV budget from campaign
        return true;
    }
}
