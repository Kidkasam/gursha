<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\AuthIdentity\Contracts\UserTargetingInterface;
use App\Modules\CampaignMedia\Models\Campaign;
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
            ->whereColumn('remaining_budget', '>=', 'reward_per_view')
            ->where(function ($q) {
                $q->whereNull('started_at')
                    ->orWhere('started_at', '<=', now());
            })
            ->where(function ($q) {
                $q->whereNull('completed_at')
                    ->orWhere('completed_at', '>=', now());
            });

        // Exclude campaigns the viewer has already successfully completed & earned from
        if ($userId !== null) {
            $query->whereDoesntHave('adInteractions', function ($q) use ($userId) {
                $q->where('user_id', $userId)
                    ->where('completed', true)
                    ->where('quiz_passed', true);
            });
        }

        // Apply viewer demographic targeting when demographics are present
        if ($viewerDemographics !== null) {
            // City targeting filter (treat null or empty JSON array as unrestricted)
            if (! empty($viewerDemographics->city)) {
                $query->where(function ($q) use ($viewerDemographics) {
                    $q->whereNull('target_cities')
                        ->orWhereJsonLength('target_cities', 0)
                        ->orWhereJsonContains('target_cities', $viewerDemographics->city);
                });
            }

            // Gender targeting filter (treat null or empty JSON array as unrestricted)
            if (! empty($viewerDemographics->gender)) {
                $query->where(function ($q) use ($viewerDemographics) {
                    $q->whereNull('target_genders')
                        ->orWhereJsonLength('target_genders', 0)
                        ->orWhereJsonContains('target_genders', $viewerDemographics->gender);
                });
            }

            // Age targeting filter
            if ($viewerDemographics->age !== null) {
                $query->where(function ($q) use ($viewerDemographics) {
                    $q->where(function ($sub) use ($viewerDemographics) {
                        $sub->whereNull('min_age')
                            ->orWhere('min_age', '<=', $viewerDemographics->age);
                    })->where(function ($sub) use ($viewerDemographics) {
                        $sub->whereNull('max_age')
                            ->orWhere('max_age', '>=', $viewerDemographics->age);
                    });
                });
            }
        }

        $ordered = $query->orderByDesc('reward_per_view')->orderByDesc('id');

        return $perPage !== null
            ? $ordered->paginate($perPage)
            : $ordered->get();
    }
}
