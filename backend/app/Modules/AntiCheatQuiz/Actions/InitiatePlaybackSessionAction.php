<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;

class InitiatePlaybackSessionAction
{
    public function execute(int $userId, int $campaignId): AdInteraction
    {
        $campaign = Campaign::where('status', CampaignStatus::ACTIVE)->findOrFail($campaignId);

        $interaction = AdInteraction::create([
            'user_id'         => $userId,
            'campaign_id'     => $campaignId,
            'watched_seconds' => 0,
            'completed'       => false,
            'quiz_passed'     => false,
            'telemetry_flags' => [],
            'created_at'      => now(),
            'updated_at'      => now(),
        ]);

        $interaction->setRelation('campaign', $campaign);

        // Retrieve or generate an anti-cheat attention verification question for this campaign
        $question = Question::where('campaign_id', $campaignId)->inRandomOrder()->first();

        if (! $question) {
            $question = Question::create([
                'campaign_id'    => $campaignId,
                'question_text'  => 'Did you watch this sponsored video with full attention?',
                'options'        => ['Yes, I watched it attentively', 'No, I was away', 'I skipped it', 'Not sure'],
                'correct_option' => 'Yes, I watched it attentively',
            ]);
        }

        $interaction->setRelation('question', $question);

        return $interaction;
    }
}
