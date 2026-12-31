<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\AuthIdentity\Contracts\UserTargetingInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Support\CampaignEligibility;
use App\Shared\Enums\CampaignStatus;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class FetchEligibleCampaignsAction
{
    public function __construct(
        private readonly ?UserTargetingInterface $userTargeting = null
    ) {}

    public function execute(?int $userId = null, ?int $perPage = null): Collection|LengthAwarePaginator
    {
        $viewerDemographics = ($userId !== null && $this->userTargeting !== null)
            ? $this->userTargeting->getViewerDemographics($userId)
            : null;

        $query = Campaign::query()
            ->where('status', CampaignStatus::ACTIVE)
            ->whereColumn('remaining_budget', '>=', 'reward_per_view');

        CampaignEligibility::applyScheduleScope($query);

        // Exclude campaigns the viewer has already successfully completed & earned from
        if ($userId !== null) {
            $query->whereDoesntHave('adInteractions', function ($q) use ($userId) {
                $q->where('user_id', $userId)
                    ->where('completed', true)
                    ->where('quiz_passed', true);
            });
        }

        // Apply viewer demographic targeting when demographics are present
        CampaignEligibility::applyTargetingScope($query, $viewerDemographics);

        $ordered = $query->orderByDesc('reward_per_view')->orderByDesc('id');

        return $perPage !== null
            ? $ordered->paginate($perPage)
            : $ordered->get();
    }
}
