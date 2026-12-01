<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\Enums\WithdrawalStatus;

class CompilePlatformFinancialsAction
{
    public function __construct(
        private readonly BuildTimeSeriesAction $timeSeriesAction = new BuildTimeSeriesAction()
    ) {}

    /**
     * Compute platform-wide margins, advertiser spend, viewer rewards, demographics, and real time series.
     *
     * @return array<string, mixed>
     */
    public function execute(int $days = 30): array
    {
        // 1. Campaign Escrow & Ad Spend
        $totalCommittedBudget = (float) Campaign::query()->sum('budget');
        $remainingEscrowBudget = (float) Campaign::query()->sum('remaining_budget');
        $consumedAdSpend = max(0.0, $totalCommittedBudget - $remainingEscrowBudget);

        $activeCampaignsCount = Campaign::query()
            ->where('status', CampaignStatus::ACTIVE)
            ->count();

        // 2. Viewer Ledger & Disbursement
        $totalViewerRewards = (float) WalletLedger::query()
            ->where('type', LedgerEntryType::CREDIT_REWARD)
            ->sum('amount');

        $totalDisbursed = (float) WithdrawalRequest::query()
            ->where('status', WithdrawalStatus::COMPLETED)
            ->sum('amount');

        $pendingDisbursements = (float) WithdrawalRequest::query()
            ->where('status', WithdrawalStatus::PENDING)
            ->sum('amount');

        // 3. Platform Gross Profit & Margins
        $grossProfit = max(0.0, $consumedAdSpend - $totalViewerRewards);
        $marginPercentage = $consumedAdSpend > 0.0
            ? round(($grossProfit / $consumedAdSpend) * 100, 2)
            : 0.0;

        // 4. Global Anti-Fraud & Attention Telemetry
        $totalViews = AdInteraction::query()->count();
        $completedViews = AdInteraction::query()->where('completed', true)->count();
        $quizPassedCount = AdInteraction::query()->where('quiz_passed', true)->count();

        $overallComprehension = $completedViews > 0
            ? round(($quizPassedCount / $completedViews) * 100, 1)
            : 0.0;

        $attentionScore = $totalViews > 0
            ? round(($completedViews / $totalViews) * 100, 1)
            : 100.0;

        $blockedSkips = AdInteraction::query()
            ->whereNotNull('telemetry_flags')
            ->get(['telemetry_flags'])
            ->filter(function ($row) {
                $flags = $row->telemetry_flags ?? [];
                return !empty($flags);
            })
            ->count();

        // 5. Real Ethiopian City Aggregation (Survey responses first, else authenticated AdInteractions)
        $cityCounts = SurveyResponse::query()
            ->join('users', 'survey_responses.user_id', '=', 'users.id')
            ->whereNotNull('users.city')
            ->selectRaw('users.city, COUNT(*) as count')
            ->groupBy('users.city')
            ->pluck('count', 'city')
            ->toArray();

        if (empty($cityCounts)) {
            $cityCounts = AdInteraction::query()
                ->join('users', 'ad_interactions.user_id', '=', 'users.id')
                ->whereNotNull('users.city')
                ->selectRaw('users.city, COUNT(*) as count')
                ->groupBy('users.city')
                ->pluck('count', 'city')
                ->toArray();
        }

        // 6. Real Recent Operational Events
        $recentPayouts = WithdrawalRequest::query()
            ->latest('id')
            ->limit(4)
            ->get()
            ->map(function ($req) {
                $statusVal = $req->status instanceof \BackedEnum ? $req->status->value : (string) $req->status;
                $methodVal = $req->method instanceof \BackedEnum ? $req->method->value : (string) $req->method;
                return [
                    'id' => 'payout-' . $req->id,
                    'title' => ucfirst($statusVal) . ' ' . strtoupper($methodVal) . ' payout #' . $req->id,
                    'detail' => $req->account_number . ' · ' . number_format((float) $req->amount, 2) . ' ETB',
                    'created_at' => $req->created_at?->toIso8601String(),
                    'tone' => match ($statusVal) {
                        'pending' => 'amber',
                        'completed' => 'emerald',
                        'rejected', 'failed' => 'rose',
                        default => 'cyan',
                    },
                ];
            })
            ->toArray();

        $recentRewards = WalletLedger::query()
            ->where('type', LedgerEntryType::CREDIT_REWARD)
            ->latest('id')
            ->limit(3)
            ->get()
            ->map(fn ($tx) => [
                'id' => 'ledger-' . $tx->id,
                'title' => 'Verified quest credit (+' . number_format((float) $tx->amount, 2) . ' ETB)',
                'detail' => 'Ref ' . ($tx->reference ?: ('TX-' . $tx->id)),
                'created_at' => $tx->created_at?->toIso8601String(),
                'tone' => 'emerald',
            ])
            ->toArray();

        $recentEvents = collect(array_merge($recentPayouts, $recentRewards))
            ->sortByDesc('created_at')
            ->values()
            ->take(5)
            ->all();

        // 7. Real Daily Buckets
        $timeSeries = $this->timeSeriesAction->execute($days);

        return [
            'financials' => [
                'total_committed_budget' => $totalCommittedBudget,
                'remaining_escrow_budget' => $remainingEscrowBudget,
                'consumed_ad_spend' => $consumedAdSpend,
                'total_viewer_rewards' => $totalViewerRewards,
                'total_disbursed' => $totalDisbursed,
                'pending_disbursements' => $pendingDisbursements,
                'gross_profit' => $grossProfit,
                'margin_percentage' => $marginPercentage,
            ],
            'telemetry' => [
                'active_campaigns' => $activeCampaignsCount,
                'total_views' => $totalViews,
                'completed_views' => $completedViews,
                'quiz_passed_count' => $quizPassedCount,
                'overall_comprehension' => $overallComprehension,
                'attention_score' => $attentionScore,
                'blocked_skips' => $blockedSkips,
                'demographics' => [
                    'cities' => $cityCounts,
                ],
            ],
            'time_series' => $timeSeries,
            'recent_events' => $recentEvents,
        ];
    }
}
