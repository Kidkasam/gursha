<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\AuthIdentity\Contracts\UserTargetingInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Database\Eloquent\Collection;

class FetchEligibleCampaignsAction
{
    public function __construct(
        protected UserTargetingInterface $userTargeting
    ) {}

    public function execute(int $userId): Collection
    {
        // TODO: Fetch eligible ads based on targeting and daily caps
        return new Collection();
    }
}
