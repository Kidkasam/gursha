<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Commands;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ReleaseStaleBudgetReservationsCommand extends Command
{
    protected $signature = 'campaigns:release-stale-holds {--minutes=10 : Age in minutes to consider a session abandoned}';

    protected $description = 'Release held reward budgets back to campaigns for abandoned playback sessions';

    public function handle(): int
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

        foreach ($staleSessions as $session) {
            DB::transaction(function () use ($session, &$releasedCount): void {
                $campaign = Campaign::where('id', $session->campaign_id)->lockForUpdate()->first();
                $flags = $session->telemetry_flags ?? [];

                if ($campaign && ! empty($flags['budget_reserved'])) {
                    $amount = (float) ($flags['reserved_reward_amount'] ?? $campaign->reward_per_view ?? 0);
                    $campaign->remaining_budget += $amount;

                    if ($campaign->status === CampaignStatus::DEPLETED && $campaign->remaining_budget > 0) {
                        $campaign->status = CampaignStatus::ACTIVE;
                    }

                    $campaign->save();
                    $releasedCount++;
                }

                $flags['budget_reserved'] = false;
                $flags['session_expired'] = true;
                $session->telemetry_flags = $flags;
                $session->save();
            });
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
