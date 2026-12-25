<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Commands;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Shared\ValueObjects\Money;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ReleaseStaleBudgetReservationsCommand extends Command
{
    protected $signature = 'campaigns:release-stale-holds {--minutes=10 : Age in minutes to consider a session abandoned}';

    protected $description = 'Release held reward budgets back to campaigns for abandoned playback sessions';

    public function handle(CampaignBudgetInterface $campaignBudget): int
    {
        $minutes = (int) $this->option('minutes');
        $cutoff = now()->subMinutes($minutes);

        $staleSessions = AdInteraction::query()
            ->where('completed', false)
            ->where('created_at', '<', $cutoff)
            ->whereJsonContains('telemetry_flags->budget_reserved', true)
            ->limit(100)
            ->get();

        $releasedCount = 0;
        $touchedCampaignIds = [];

        foreach ($staleSessions as $session) {
            DB::transaction(function () use ($session, $campaignBudget, &$releasedCount, &$touchedCampaignIds): void {
                $locked = AdInteraction::query()
                    ->where('id', $session->id)
                    ->lockForUpdate()
                    ->first();

                if (! $locked || $locked->completed) {
                    return;
                }

                $flags = $locked->telemetry_flags ?? [];

                if (! empty($flags['budget_reserved'])) {
                    $amount = (float) ($flags['reserved_reward_amount'] ?? 0);
                    if ($amount > 0) {
                        $campaignBudget->releaseReservation(
                            (int) $locked->campaign_id,
                            Money::fromETB($amount)
                        );
                    }
                    $flags['budget_reserved'] = false;
                    $releasedCount++;
                }

                $touchedCampaignIds[(int) $locked->campaign_id] = true;
                $flags['session_expired'] = true;
                $locked->telemetry_flags = $flags;
                $locked->completed = true;
                $locked->save();
            });
        }

        foreach (array_keys($touchedCampaignIds) as $campaignId) {
            $campaignBudget->notifyIfExhausted((int) $campaignId);
        }

        if ($releasedCount > 0) {
            $this->info("Successfully released {$releasedCount} stale budget reservation(s).");
            Log::info("AntiCheat: Released {$releasedCount} stale campaign budget reservation(s).");
        } else {
            $this->info('No stale budget reservations found.');
        }

        return self::SUCCESS;
    }
}
