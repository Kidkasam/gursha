<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;

class CreateCampaignAction
{
    public function execute(array $data, int $advertiserId): Campaign
    {
        return Campaign::create([
            'advertiser_id'    => $advertiserId,
            'title'            => $data['title'],
            'video_url'        => $data['video_url'],
            'budget'           => $data['budget'],
            'remaining_budget' => $data['budget'],
            'reward_per_view'  => $data['reward_per_view'],
            'target_cities'    => $data['target_cities'] ?? null,
            'target_genders'   => $data['target_genders'] ?? null,
            'min_age'          => $data['min_age'] ?? null,
            'max_age'          => $data['max_age'] ?? null,
            'duration_seconds' => $data['duration_seconds'] ?? 30,
            'status'           => $data['status'] ?? CampaignStatus::ACTIVE,
            'started_at'       => $data['started_at'] ?? now(),
            'completed_at'     => $data['completed_at'] ?? null,
        ]);
    }
}
