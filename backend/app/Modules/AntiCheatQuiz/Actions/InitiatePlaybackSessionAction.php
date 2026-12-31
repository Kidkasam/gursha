<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Http\Middleware\EnforceDailyAdCap;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class InitiatePlaybackSessionAction
{
    private const ACTIVE_SESSION_COOLDOWN_SECONDS = 120; // 2 minutes lock to prevent concurrent multi-tab farming

    public function __construct(
        protected CampaignBudgetInterface $campaignBudget
    ) {}

    public function execute(int $userId, int $campaignId): AdInteraction
    {
        return DB::transaction(function () use ($userId, $campaignId): AdInteraction {
            // 1. Lock the user record to prevent race conditions from concurrent clicks / tabs
            User::where('id', $userId)->lockForUpdate()->firstOrFail();

            // 1a. Prevent repeat farming on an already-rewarded campaign
            $alreadyRewarded = AdInteraction::where('user_id', $userId)
                ->where('campaign_id', $campaignId)
                ->where('completed', true)
                ->where('quiz_passed', true)
                ->exists();

            if ($alreadyRewarded) {
                abort(409, 'You have already earned the reward for this campaign.');
            }

            // 1b. Atomically verify daily ad cap inside the locked transaction
            $dailyCap = (int) config('services.ads.daily_cap', EnforceDailyAdCap::DEFAULT_DAILY_CAP);
            $completedToday = AdInteraction::where('user_id', $userId)
                ->where('completed', true)
                ->where('quiz_passed', true)
                ->where('created_at', '>=', today())
                ->count();

            if ($completedToday >= $dailyCap) {
                abort(429, "Daily ad viewing limit reached ({$dailyCap}/{$dailyCap} ads). Please return tomorrow for new rewarded campaigns.");
            }

            // 2. Enforce single active playback session per viewer
            $activeSession = AdInteraction::where('user_id', $userId)
                ->where('completed', false)
                ->where('created_at', '>=', now()->subMinutes(10))
                ->latest('id')
                ->first();

            if ($activeSession !== null) {
                $secondsSinceStart = max(0, (int) $activeSession->created_at->diffInSeconds(now(), false));

                if ($secondsSinceStart < self::ACTIVE_SESSION_COOLDOWN_SECONDS) {
                    abort(409, 'You already have an active ad session in progress. Please finish your active session or wait before starting a new one.');
                }

                // Release held budget via CampaignMedia contract and expire stale session
                $flags = $activeSession->telemetry_flags ?? [];
                if (! empty($flags['budget_reserved'])) {
                    $staleCampaignId = (int) $activeSession->campaign_id;
                    $heldAmount = (float) ($flags['reserved_reward_amount'] ?? 0);
                    if ($heldAmount > 0) {
                        $this->campaignBudget->releaseReservation(
                            $staleCampaignId,
                            Money::fromETB($heldAmount)
                        );
                        DB::afterCommit(function () use ($staleCampaignId): void {
                            $this->campaignBudget->notifyIfExhausted($staleCampaignId);
                        });
                    }
                    $flags['budget_reserved'] = false;
                }

                $flags['session_expired'] = true;
                $activeSession->telemetry_flags = $flags;
                $activeSession->completed = true;
                $activeSession->save();
            }

            // 3. Atomically verify schedule/targeting eligibility and reserve reward budget via CampaignMedia contract
            $rewardMoney = $this->campaignBudget->reserveReward($campaignId, $userId);

            // 4. Retrieve an anti-cheat attention verification question for this campaign
            $question = Question::where('campaign_id', $campaignId)->inRandomOrder()->first();

            if (! $question) {
                if ((bool) config('services.ads.require_campaign_question', false)) {
                    abort(422, 'Campaign cannot start playback because no recall verification question is configured.');
                }

                Log::warning('playback.fallback_question_generated', [
                    'campaign_id' => $campaignId,
                    'user_id' => $userId,
                ]);

                $question = Question::firstOrCreate(
                    ['campaign_id' => $campaignId],
                    [
                        'question_text' => 'Did you watch this sponsored video with full attention?',
                        'options' => ['Yes, I watched it attentively', 'No, I was away', 'I skipped it', 'Not sure'],
                        'correct_option' => 'Yes, I watched it attentively',
                    ]
                );
            }

            // 5. Create new session bound to this campaign and assigned question
            $interaction = AdInteraction::create([
                'user_id' => $userId,
                'campaign_id' => $campaignId,
                'watched_seconds' => 0,
                'completed' => false,
                'quiz_passed' => false,
                'telemetry_flags' => [
                    'budget_reserved' => true,
                    'reserved_reward_amount' => $rewardMoney->toDecimal(),
                    'assigned_question_id' => $question->id,
                ],
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $interaction->load('campaign');
            $interaction->setRelation('question', $question);

            return $interaction;
        });
    }
}
