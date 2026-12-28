<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Events\AdVerifiedSuccessfully;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class VerifyAndRewardSessionAction
{
    public function __construct(
        protected CampaignBudgetInterface $campaignBudget,
        protected WalletBalanceInterface $walletBalance
    ) {}

    public function execute(int $sessionId, bool $assumeQuizPassed = false): bool
    {
        return DB::transaction(function () use ($sessionId, $assumeQuizPassed): bool {
            $session = AdInteraction::where('id', $sessionId)
                ->lockForUpdate()
                ->with('campaign')
                ->firstOrFail();

            if ($session->completed || (! $assumeQuizPassed && ! $session->quiz_passed)) {
                return false;
            }

            $flags = $session->telemetry_flags ?? [];
            $budgetReserved = ! empty($flags['budget_reserved']);
            $reward = Money::fromETB((float) ($flags['reserved_reward_amount'] ?? $session->campaign->reward_per_view));

            $releaseHeldBudget = function () use ($session, $reward, &$flags): void {
                $campaignIdToNotify = (int) $session->campaign_id;
                $this->campaignBudget->releaseReservation($campaignIdToNotify, $reward);
                $flags['budget_reserved'] = false;
                $session->telemetry_flags = $flags;
                $session->save();

                DB::afterCommit(function () use ($campaignIdToNotify): void {
                    $this->campaignBudget->notifyIfExhausted($campaignIdToNotify);
                });
            };

            $rejectAndClose = function () use ($session, $budgetReserved, $releaseHeldBudget, &$flags): void {
                // Close rejected cheat/failure sessions atomically so quiz_passed never stays true and replay is blocked.
                $session->quiz_passed = false;
                $session->completed = true;
                $session->telemetry_flags = $flags;

                if ($budgetReserved) {
                    $releaseHeldBudget();
                } else {
                    $session->save();
                }
            };

            // 1. Playback violations check
            if (
                ! empty($flags['seek_violation'])
                || ! empty($flags['excessive_blur'])
                || ! empty($flags['speed_hack_detected'])
                || ! empty($flags['insufficient_watch_telemetry'])
            ) {
                $rejectAndClose();

                return false;
            }

            // 2. Server-side elapsed time and real telemetry progress verification
            $minDuration = (int) ($session->campaign?->duration_seconds ?? 30);
            $requiredWatchSeconds = max(5, $minDuration - 2);
            $elapsedSeconds = max(0, (int) $session->created_at->diffInSeconds(now(), false));
            if ($elapsedSeconds < $requiredWatchSeconds) {
                $flags['speed_hack_detected'] = true;
                $rejectAndClose();

                return false;
            }

            if ((float) $session->watched_seconds < (float) $requiredWatchSeconds) {
                $flags['insufficient_watch_telemetry'] = true;
                $rejectAndClose();

                return false;
            }

            // 3. If budget was not reserved at start (legacy session fallback), deduct atomically via contract
            if (! $budgetReserved) {
                $deducted = $this->campaignBudget->deductBudget(
                    (int) $session->campaign_id,
                    $reward
                );

                if (! $deducted) {
                    $rejectAndClose();

                    return false;
                }
            }

            // 4. Credit reward to viewer wallet (required contract; fail closed if uncredited)
            $credited = $this->walletBalance->credit(
                $session->user_id,
                $reward,
                "ad_reward_session_{$session->id}"
            );

            if (! $credited) {
                $rejectAndClose();

                return false;
            }

            $session->quiz_passed = true;
            $session->completed = true;
            $flags['budget_reserved'] = false;
            $flags['budget_finalized'] = true;
            $session->telemetry_flags = $flags;
            $session->save();

            $userId = (int) $session->user_id;
            $campaignId = (int) $session->campaign_id;
            $committedSession = $session->fresh(['campaign']) ?? $session;

            // 5. Sync cache counter, domain event, and exhaustion check strictly after DB commit
            DB::afterCommit(function () use ($userId, $campaignId, $committedSession): void {
                $today = today()->toDateString();
                $cacheKey = "user:{$userId}:completed_ads:{$today}";
                $secondsUntilMidnight = max(1, (int) now()->diffInSeconds(now()->endOfDay()->addSecond(), false));

                if (Cache::has($cacheKey)) {
                    Cache::increment($cacheKey);
                } else {
                    $dailyCompleted = AdInteraction::query()
                        ->where('user_id', $userId)
                        ->where('completed', true)
                        ->where('quiz_passed', true)
                        ->where('created_at', '>=', today())
                        ->count();
                    Cache::put($cacheKey, $dailyCompleted, $secondsUntilMidnight);
                }

                AdVerifiedSuccessfully::dispatch($committedSession);
                $this->campaignBudget->notifyIfExhausted($campaignId);
            });

            return true;
        });
    }
}
