<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;

class InitiatePlaybackSessionAction
{
    public function execute(int $userId, int $campaignId): AdInteraction
    {
        $campaign = Campaign::where('status', CampaignStatus::ACTIVE)->findOrFail($campaignId);

        $data = AdInteraction::create([
            'user_id'=> $userId,
            'campaign_id' =>$campaignId,
            'watched_seconds'=> 0,
            'completed' => false,
            'quiz_passed' => false,
            'telemetry_flags'=> [],
            'created_at'=> now(),
            'updated_at'=> now(),
        ]);
        return $data;

        
    }
}
