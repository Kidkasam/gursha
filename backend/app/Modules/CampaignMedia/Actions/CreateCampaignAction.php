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
            'advertiser_id' => $advertiserId,
            'title' => $data['title'],
            'video_url' => $data['video_url'],
            'budget' => $data['budget'],
            'remaining_budget' => $data['budget'],
            'reward_per_view' => $data['reward_per_view'],
            'status' => $data['status'] ?? CampaignStatus::ACTIVE,
            'started_at' => $data['started_at'] ?? now(),
            'completed_at' => $data['completed_at'] ?? null,
        ]);
    }
}
