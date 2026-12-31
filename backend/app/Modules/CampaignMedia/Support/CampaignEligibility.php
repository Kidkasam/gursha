<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Support;

use App\Modules\AuthIdentity\DTOs\UserDemographicDTO;
use App\Modules\CampaignMedia\Models\Campaign;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;

final class CampaignEligibility
{
    /**
     * @param  Builder<Campaign>  $query
     * @return Builder<Campaign>
     */
    public static function applyScheduleScope(Builder $query, ?CarbonInterface $now = null): Builder
    {
        $timestamp = $now ?? now();

        return $query
            ->where(function (Builder $q) use ($timestamp): void {
                $q->whereNull('started_at')
                    ->orWhere('started_at', '<=', $timestamp);
            })
            ->where(function (Builder $q) use ($timestamp): void {
                $q->whereNull('completed_at')
                    ->orWhere('completed_at', '>=', $timestamp);
            });
    }

    /**
     * @param  Builder<Campaign>  $query
     * @return Builder<Campaign>
     */
    public static function applyTargetingScope(Builder $query, ?UserDemographicDTO $demographics): Builder
    {
        if ($demographics === null) {
            return $query;
        }

        if (! empty($demographics->city)) {
            $query->where(function (Builder $q) use ($demographics): void {
                $q->whereNull('target_cities')
                    ->orWhereJsonLength('target_cities', 0)
                    ->orWhereJsonContains('target_cities', $demographics->city);
            });
        }

        if (! empty($demographics->gender)) {
            $query->where(function (Builder $q) use ($demographics): void {
                $q->whereNull('target_genders')
                    ->orWhereJsonLength('target_genders', 0)
                    ->orWhereJsonContains('target_genders', $demographics->gender);
            });
        }

        if ($demographics->age !== null) {
            $query->where(function (Builder $q) use ($demographics): void {
                $q->where(function (Builder $sub) use ($demographics): void {
                    $sub->whereNull('min_age')
                        ->orWhere('min_age', '<=', $demographics->age);
                })->where(function (Builder $sub) use ($demographics): void {
                    $sub->whereNull('max_age')
                        ->orWhere('max_age', '>=', $demographics->age);
                });
            });
        }

        return $query;
    }

    public static function isWithinScheduleWindow(Campaign $campaign, ?CarbonInterface $now = null): bool
    {
        $timestamp = $now ?? now();

        if ($campaign->started_at !== null && $campaign->started_at->greaterThan($timestamp)) {
            return false;
        }

        if ($campaign->completed_at !== null && $campaign->completed_at->lessThan($timestamp)) {
            return false;
        }

        return true;
    }

    public static function matchesViewerTargeting(Campaign $campaign, ?UserDemographicDTO $demographics): bool
    {
        if ($demographics === null) {
            return true;
        }

        $targetCities = is_array($campaign->target_cities) ? array_values(array_filter($campaign->target_cities, 'is_string')) : [];
        if ($targetCities !== [] && ! empty($demographics->city)) {
            $normalizedViewerCity = strtolower(trim($demographics->city));
            $cityMatched = false;
            foreach ($targetCities as $city) {
                if (strtolower(trim($city)) === $normalizedViewerCity) {
                    $cityMatched = true;
                    break;
                }
            }
            if (! $cityMatched) {
                return false;
            }
        }

        $targetGenders = is_array($campaign->target_genders) ? array_values(array_filter($campaign->target_genders, 'is_string')) : [];
        if ($targetGenders !== [] && ! empty($demographics->gender)) {
            $normalizedViewerGender = strtolower(trim($demographics->gender));
            $genderMatched = false;
            foreach ($targetGenders as $gender) {
                if (strtolower(trim($gender)) === $normalizedViewerGender) {
                    $genderMatched = true;
                    break;
                }
            }
            if (! $genderMatched) {
                return false;
            }
        }

        if ($demographics->age !== null) {
            if ($campaign->min_age !== null && $demographics->age < $campaign->min_age) {
                return false;
            }

            if ($campaign->max_age !== null && $demographics->age > $campaign->max_age) {
                return false;
            }
        }

        return true;
    }
}
