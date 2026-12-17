<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Support\Carbon;

class BuildTimeSeriesAction
{
    /**
     * Aggregate real database activity buckets over the requested window (7, 30, or 90 days).
     * Works identically across SQLite, MySQL, and PostgreSQL without dialect-specific SQL.
     *
     * @return array<int, array<string, mixed>>
     */
    public function execute(int $days = 30, ?int $campaignId = null, float $rewardPerView = 0.0): array
    {
        $clampedDays = $days <= 7 ? 7 : ($days >= 90 ? 90 : 30);
        $bucketCount = match ($clampedDays) {
            7 => 7,
            90 => 12,
            default => 10,
        };

        $now = Carbon::now()->endOfDay();
        $start = $now->copy()->subDays($clampedDays - 1)->startOfDay();
        $totalSeconds = max(1, $now->getTimestamp() - $start->getTimestamp() + 1);

        $buckets = [];
        for ($i = 0; $i < $bucketCount; $i++) {
            $bucketEndTs = (int) round(
                $start->getTimestamp() + (($i + 1) / $bucketCount) * $totalSeconds
            );
            $bucketDate = Carbon::createFromTimestamp($bucketEndTs);
            $buckets[$i] = [
                'label' => $i === $bucketCount - 1 ? 'Now' : $bucketDate->format('M j'),
                'date' => $bucketDate->toDateString(),
                'is_now' => $i === $bucketCount - 1,
                'views' => 0,
                'completed_views' => 0,
                'quiz_passed' => 0,
                'blocked_skips' => 0,
                'recall_rate' => 0.0,
                'spend_etb' => 0.0,
                'disbursed_etb' => 0.0,
            ];
        }

        $resolveIndex = static function ($createdAt) use ($start, $totalSeconds, $bucketCount): int {
            $ts = Carbon::parse($createdAt)->getTimestamp();
            $ratio = ($ts - $start->getTimestamp()) / $totalSeconds;

            return max(0, min($bucketCount - 1, (int) floor($ratio * $bucketCount)));
        };

        $interactions = AdInteraction::query()
            ->when($campaignId !== null, fn ($q) => $q->where('campaign_id', $campaignId))
            ->where('created_at', '>=', $start)
            ->select(['id', 'completed', 'quiz_passed', 'telemetry_flags', 'created_at'])
            ->lazyById(500);

        foreach ($interactions as $item) {
            $idx = $resolveIndex($item->created_at);
            $buckets[$idx]['views']++;
            if ($item->completed) {
                $buckets[$idx]['completed_views']++;
            }
            if ($item->quiz_passed) {
                $buckets[$idx]['quiz_passed']++;
            }
            $flags = $item->telemetry_flags ?? [];
            if (! empty($flags)) {
                $buckets[$idx]['blocked_skips']++;
            }
        }

        if ($campaignId !== null) {
            foreach ($buckets as $idx => $b) {
                $buckets[$idx]['spend_etb'] = round($b['quiz_passed'] * $rewardPerView, 2);
            }
        } else {
            $ledgerCredits = WalletLedger::query()
                ->where('type', LedgerEntryType::CREDIT_REWARD)
                ->where('created_at', '>=', $start)
                ->select(['id', 'amount', 'created_at'])
                ->lazyById(500);

            foreach ($ledgerCredits as $tx) {
                $idx = $resolveIndex($tx->created_at);
                $buckets[$idx]['spend_etb'] = round($buckets[$idx]['spend_etb'] + (float) $tx->amount, 2);
            }

            $payouts = WithdrawalRequest::query()
                ->where('status', WithdrawalStatus::COMPLETED)
                ->where('created_at', '>=', $start)
                ->select(['id', 'amount', 'created_at'])
                ->lazyById(500);

            foreach ($payouts as $payout) {
                $idx = $resolveIndex($payout->created_at);
                $buckets[$idx]['disbursed_etb'] = round($buckets[$idx]['disbursed_etb'] + (float) $payout->amount, 2);
            }
        }

        foreach ($buckets as $idx => $b) {
            $buckets[$idx]['recall_rate'] = $b['completed_views'] > 0
                ? round(($b['quiz_passed'] / $b['completed_views']) * 100, 1)
                : 0.0;
        }

        return $buckets;
    }
}
