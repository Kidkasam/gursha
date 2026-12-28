<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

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

        if ($campaignId !== null && $rewardPerView <= 0.0) {
            $rewardPerView = (float) (Campaign::whereKey($campaignId)->value('reward_per_view') ?? 0.0);
        }

        $startFormatted = $start->format('Y-m-d H:i:s');
        $cutoffStrings = [];
        for ($i = 1; $i < $bucketCount; $i++) {
            $cutoffTs = $start->getTimestamp() + (int) ceil(($i * $totalSeconds) / $bucketCount);
            $cutoffStrings[] = Carbon::createFromTimestamp($cutoffTs)->format('Y-m-d H:i:s');
        }

        [$caseSql, $caseBindings] = $this->buildBucketCaseExpression('created_at', $cutoffStrings, $bucketCount);

        $interactionBase = DB::table('ad_interactions')
            ->when($campaignId !== null, fn ($q) => $q->where('campaign_id', $campaignId))
            ->where('created_at', '>=', $startFormatted)
            ->selectRaw("{$caseSql} as bucket_idx, completed, quiz_passed", $caseBindings);

        $interactionRows = DB::query()
            ->fromSub($interactionBase, 't')
            ->select('bucket_idx')
            ->selectRaw('COUNT(*) as views')
            ->selectRaw('COALESCE(SUM(CASE WHEN completed = true THEN 1 ELSE 0 END), 0) as completed_views')
            ->selectRaw('COALESCE(SUM(CASE WHEN quiz_passed = true THEN 1 ELSE 0 END), 0) as quiz_passed')
            ->groupBy('bucket_idx')
            ->get();

        foreach ($interactionRows as $row) {
            $idx = max(0, min($bucketCount - 1, (int) $row->bucket_idx));
            $buckets[$idx]['views'] += (int) ($row->views ?? 0);
            $buckets[$idx]['completed_views'] += (int) ($row->completed_views ?? 0);
            $buckets[$idx]['quiz_passed'] += (int) ($row->quiz_passed ?? 0);
        }

        $violationBase = AdInteraction::query()
            ->withTelemetryViolation()
            ->when($campaignId !== null, fn ($q) => $q->where('campaign_id', $campaignId))
            ->where('created_at', '>=', $startFormatted)
            ->toBase()
            ->selectRaw("{$caseSql} as bucket_idx", $caseBindings);

        $violationRows = DB::query()
            ->fromSub($violationBase, 'v')
            ->select('bucket_idx')
            ->selectRaw('COUNT(*) as blocked_skips')
            ->groupBy('bucket_idx')
            ->get();

        foreach ($violationRows as $row) {
            $idx = max(0, min($bucketCount - 1, (int) $row->bucket_idx));
            $buckets[$idx]['blocked_skips'] += (int) ($row->blocked_skips ?? 0);
        }

        if ($campaignId !== null) {
            foreach ($buckets as $idx => $b) {
                $buckets[$idx]['spend_etb'] = round($b['quiz_passed'] * $rewardPerView, 2);
            }
        } else {
            $ledgerBase = DB::table('wallet_ledgers')
                ->where('type', LedgerEntryType::CREDIT_REWARD->value)
                ->where('created_at', '>=', $startFormatted)
                ->selectRaw("{$caseSql} as bucket_idx, amount", $caseBindings);

            $ledgerRows = DB::query()
                ->fromSub($ledgerBase, 'l')
                ->select('bucket_idx')
                ->selectRaw('COALESCE(SUM(amount), 0) as total_amount')
                ->groupBy('bucket_idx')
                ->get();

            foreach ($ledgerRows as $row) {
                $idx = max(0, min($bucketCount - 1, (int) $row->bucket_idx));
                $buckets[$idx]['spend_etb'] = round($buckets[$idx]['spend_etb'] + (float) ($row->total_amount ?? 0), 2);
            }

            [$payoutCaseSql, $payoutBindings] = $this->buildBucketCaseExpression(
                'COALESCE(processed_at, created_at)',
                $cutoffStrings,
                $bucketCount
            );

            $payoutBase = DB::table('withdrawal_requests')
                ->where('status', WithdrawalStatus::COMPLETED->value)
                ->whereRaw('COALESCE(processed_at, created_at) >= ?', [$startFormatted])
                ->selectRaw("{$payoutCaseSql} as bucket_idx, amount", $payoutBindings);

            $payoutRows = DB::query()
                ->fromSub($payoutBase, 'p')
                ->select('bucket_idx')
                ->selectRaw('COALESCE(SUM(amount), 0) as total_amount')
                ->groupBy('bucket_idx')
                ->get();

            foreach ($payoutRows as $row) {
                $idx = max(0, min($bucketCount - 1, (int) $row->bucket_idx));
                $buckets[$idx]['disbursed_etb'] = round($buckets[$idx]['disbursed_etb'] + (float) ($row->total_amount ?? 0), 2);
            }
        }

        foreach ($buckets as $idx => $b) {
            $buckets[$idx]['recall_rate'] = $b['completed_views'] > 0
                ? round(($b['quiz_passed'] / $b['completed_views']) * 100, 1)
                : 0.0;
        }

        return $buckets;
    }

    /**
     * Build a dialect-neutral SQL CASE expression mapping timestamps to bucket index 0..bucketCount-1.
     *
     * @param  list<string>  $cutoffStrings
     * @return array{0: string, 1: list<string>}
     */
    private function buildBucketCaseExpression(string $columnExpr, array $cutoffStrings, int $bucketCount): array
    {
        if (empty($cutoffStrings)) {
            return [(string) max(0, $bucketCount - 1), []];
        }

        $branches = [];
        $bindings = [];
        foreach ($cutoffStrings as $idx => $cutoff) {
            $branches[] = "WHEN {$columnExpr} < ? THEN {$idx}";
            $bindings[] = $cutoff;
        }

        $lastBucket = $bucketCount - 1;

        return ['CASE ' . implode(' ', $branches) . " ELSE {$lastBucket} END", $bindings];
    }
}
