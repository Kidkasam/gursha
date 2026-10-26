<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\AuthIdentity\Contracts\UserTargetingInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Database\Eloquent\Collection;
use App\Shared\Enums\CampaignStatus;

class FetchEligibleCampaignsAction
{
    public function __construct(
        private readonly ?UserTargetingInterface $userTargeting = null
    ) {}

    public function execute(?int $userId = null): Collection
    {
        $viewerDemographics = ($userId !== null && $this->userTargeting !== null)
            ? $this->userTargeting->getViewerDemographics($userId)
            : null;

        return Campaign::where('status', CampaignStatus::ACTIVE)
                        ->whereColumn('remaining_budget' ,'>=', 'reward_per_view')
                        ->where(function ($query) {
                            $query->whereNull('started_at')
                            ->orWhere('started_at', '<=', now());
                        })
                        ->where(function ($query) {
                            $query->whereNull('completed_at')
                            ->orWhere('completed_at', '>=', now());
                        })
                        ->orderByDesc('reward_per_view')
                        ->get();
    }
}
