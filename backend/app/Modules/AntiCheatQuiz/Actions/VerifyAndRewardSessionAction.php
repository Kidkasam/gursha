<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Events\AdVerifiedSuccessfully;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Actions\DeductCampaignBudgetAction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Shared\Enums\CampaignStatus;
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
            $budgetReserved = ! empty($flags['budget_reserved']);
            $reward = Money::fromETB((float) $session->campaign->reward_per_view);

            // Function to release reserved budget back to campaign on verification failure
            $releaseHeldBudget = function () use ($session, $reward, &$flags): void {
                $campaign = Campaign::where('id', $session->campaign_id)->lockForUpdate()->first();
                if ($campaign) {
                    $campaign->remaining_budget += $reward->amount;
                    if ($campaign->status === CampaignStatus::DEPLETED && $campaign->remaining_budget > 0) {
                        $campaign->status = CampaignStatus::ACTIVE;
                    }
                    $campaign->save();
                }
                $flags['budget_reserved'] = false;
                $session->telemetry_flags = $flags;
                $session->save();
            };

            // 1. Playback violations check
            if (! empty($flags['seek_violation']) || ! empty($flags['excessive_blur']) || ! empty($flags['speed_hack_detected'])) {
                if ($budgetReserved) {
                    $releaseHeldBudget();
                }

                return false;
            }

            // 2. Server-side elapsed time verification (clock-skew safe)
            $minDuration = (int) ($session->campaign?->duration_seconds ?? 30);
            $elapsedSeconds = max(0, (int) $session->created_at->diffInSeconds(now(), false));
            if ($elapsedSeconds < max(5, $minDuration - 2)) {
                $flags['speed_hack_detected'] = true;
                if ($budgetReserved) {
                    $releaseHeldBudget();
                } else {
                    $session->telemetry_flags = $flags;
                    $session->save();
                }

                return false;
            }

            // 3. If budget was not reserved at start (legacy session fallback), deduct atomically now
            if (! $budgetReserved) {
                $deducted = $this->deductBudgetAction->execute(
                    $session->campaign_id,
                    $reward
                );

                if (! $deducted) {
                    return false;
                }
            }

            // 4. Credit reward to viewer wallet
            $credited = $this->walletBalance?->credit(
                $session->user_id,
                $reward,
                "ad_reward_session_{$session->id}"
            );

            if ($this->walletBalance !== null && ! $credited) {
                // If crediting wallet fails, refund budget back to campaign
                if ($budgetReserved) {
                    $releaseHeldBudget();
                }

                return false;
            }

            $session->completed = true;
            $flags['budget_reserved'] = false;
            $flags['budget_finalized'] = true;
            $session->telemetry_flags = $flags;
            $session->save();

            // 5. Sync user's daily completed ad count in cache
            $today = today()->toDateString();
            $cacheKey = "user:{$session->user_id}:completed_ads:{$today}";
            $secondsUntilMidnight = max(1, (int) now()->diffInSeconds(now()->endOfDay()->addSecond(), false));

            if (Cache::has($cacheKey)) {
                Cache::increment($cacheKey);
            } else {
                $dailyCompleted = AdInteraction::query()
                    ->where('user_id', $session->user_id)
                    ->where('completed', true)
                    ->where('quiz_passed', true)
                    ->where('created_at', '>=', today())
                    ->count();
                Cache::put($cacheKey, $dailyCompleted, $secondsUntilMidnight);
            }

            AdVerifiedSuccessfully::dispatch($session);

            return true;
        });
    }
}
