<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\DTOs\CampaignDTO;
use App\Modules\CampaignMedia\Models\Campaign;

class CreateCampaignAction
{
    public function execute(CampaignDTO $dto): Campaign
    {
        // TODO: Persist new campaign
        return new Campaign();
    }
}
