<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use Illuminate\Support\Facades\DB;

class InitiatePlaybackSessionAction
{
    private const ACTIVE_SESSION_COOLDOWN_SECONDS = 120; // 2 minutes lock to prevent concurrent multi-tab farming

    public function execute(int $userId, int $campaignId): AdInteraction
    {
        return DB::transaction(function () use ($userId, $campaignId): AdInteraction {
            // 1. Lock the user record to prevent race conditions from concurrent clicks / tabs
            User::where('id', $userId)->lockForUpdate()->first();

            // 2. Enforce single active playback session per viewer
            $activeSession = AdInteraction::where('user_id', $userId)
                ->where('completed', false)
                ->where('created_at', '>=', now()->subMinutes(10))
                ->latest('id')
                ->first();

            if ($activeSession !== null) {
                $secondsSinceStart = abs((int) now()->diffInSeconds($activeSession->created_at));

                if ($secondsSinceStart < self::ACTIVE_SESSION_COOLDOWN_SECONDS) {
                    abort(409, 'You already have an active ad session in progress. Please finish your active session or wait before starting a new one.');
                }

                // If older than cooldown window, automatically release held budget and expire the stale session
                $flags = $activeSession->telemetry_flags ?? [];
                if (! empty($flags['budget_reserved'])) {
                    $oldCampaign = Campaign::where('id', $activeSession->campaign_id)->lockForUpdate()->first();
                    if ($oldCampaign) {
                        $heldAmount = (float) ($flags['reserved_reward_amount'] ?? $oldCampaign->reward_per_view ?? 0);
                        $oldCampaign->remaining_budget += $heldAmount;
                        if ($oldCampaign->status === CampaignStatus::DEPLETED && $oldCampaign->remaining_budget > 0) {
                            $oldCampaign->status = CampaignStatus::ACTIVE;
                        }
                        $oldCampaign->save();
                    }
                    $flags['budget_reserved'] = false;
                }

                $flags['session_expired'] = true;
                $activeSession->telemetry_flags = $flags;
                $activeSession->completed = true;
                $activeSession->save();
            }

            // 3. Lock target campaign and verify budget
            $campaign = Campaign::where('id', $campaignId)
                ->where('status', CampaignStatus::ACTIVE)
                ->lockForUpdate()
                ->firstOrFail();

            $rewardAmount = (float) $campaign->reward_per_view;

            if ($campaign->remaining_budget < $rewardAmount) {
                abort(422, 'Campaign budget is depleted.');
            }

            // Atomically reserve reward budget from campaign upon session start
            $campaign->remaining_budget -= $rewardAmount;
            if ($campaign->remaining_budget <= 0) {
                $campaign->status = CampaignStatus::DEPLETED;
            }
            $campaign->save();

            // 4. Retrieve or generate an anti-cheat attention verification question for this campaign
            $question = Question::where('campaign_id', $campaignId)->inRandomOrder()->first();

            if (! $question) {
                $question = Question::create([
                    'campaign_id'    => $campaignId,
                    'question_text'  => 'Did you watch this sponsored video with full attention?',
                    'options'        => ['Yes, I watched it attentively', 'No, I was away', 'I skipped it', 'Not sure'],
                    'correct_option' => 'Yes, I watched it attentively',
                ]);
            }

            // 5. Create new session bound to this campaign and assigned question
            $interaction = AdInteraction::create([
                'user_id'         => $userId,
                'campaign_id'     => $campaignId,
                'watched_seconds' => 0,
                'completed'       => false,
                'quiz_passed'     => false,
                'telemetry_flags' => [
                    'budget_reserved'        => true,
                    'reserved_reward_amount' => $rewardAmount,
                    'assigned_question_id'   => $question->id,
                ],
                'created_at'      => now(),
                'updated_at'      => now(),
            ]);

            $interaction->setRelation('campaign', $campaign);
            $interaction->setRelation('question', $question);

            return $interaction;
        });
    }
}
