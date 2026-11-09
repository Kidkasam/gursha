<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Events\AdVerifiedSuccessfully;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Actions\DeductCampaignBudgetAction;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class VerifyAndRewardSessionAction
{
    public function __construct(
        protected DeductCampaignBudgetAction $deductBudgetAction,
        protected ?WalletBalanceInterface $walletBalance = null
    ) {}

    public function execute(int $sessionId): bool
    {
        return DB::transaction(function () use ($sessionId): bool {
            $session = AdInteraction::where('id', $sessionId)
                ->lockForUpdate()
                ->with('campaign')
                ->firstOrFail();

            if ($session->completed) {
                return false;
            }

            if (! $session->quiz_passed) {
                return false;
            }

            $flags = $session->telemetry_flags ?? [];
            if (! empty($flags['seek_violation']) || ! empty($flags['excessive_blur']) || ! empty($flags['speed_hack_detected'])) {
                return false;
            }

            // Server-side elapsed time verification (anti-bot playback verification)
            $minDuration = (int) ($session->campaign?->duration_seconds ?? 30);
            $elapsedSeconds = (int) now()->diffInSeconds($session->created_at);
            if ($elapsedSeconds < max(5, $minDuration - 2)) {
                $flags['speed_hack_detected'] = true;
                $session->telemetry_flags = $flags;
                $session->save();
                return false;
            }

            $reward = Money::fromETB((float) $session->campaign->reward_per_view);

            $deducted = $this->deductBudgetAction->execute(
                $session->campaign_id,
                $reward
            );

            if (! $deducted) {
                return false;
            }

            $this->walletBalance?->credit(
                $session->user_id,
                $reward,
                "ad_reward_session_{$session->id}"
            );

            $session->completed = true;
            $session->save();

            // Increment user's daily completed ad count in Redis
            $today = today()->toDateString();
            $cacheKey = "user:{$session->user_id}:completed_ads:{$today}";
            if (Cache::has($cacheKey)) {
                Cache::increment($cacheKey);
            }

            AdVerifiedSuccessfully::dispatch($session);

            return true;
        });
    }
}
