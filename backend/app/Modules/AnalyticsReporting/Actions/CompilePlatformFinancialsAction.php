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
use Illuminate\Support\Facades\Cache;

class CompilePlatformFinancialsAction
{
    public function __construct(
        private readonly BuildTimeSeriesAction $timeSeriesAction = new BuildTimeSeriesAction
    ) {}

    /**
     * Compute platform-wide margins, advertiser spend, viewer rewards, demographics, and real time series.
     *
     * @return array<string, mixed>
     */
    public function execute(int $days = 30, bool $fresh = false): array
    {
        $days = max(1, min(365, $days));
        $cacheKey = "analytics:admin_overview:{$days}";

        if ($fresh) {
            Cache::forget($cacheKey);
        }

        return Cache::remember(
            $cacheKey,
            now()->addSeconds(30),
            fn (): array => $this->compile($days)
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function compile(int $days): array
    {
        // 1. Campaign Escrow & Ad Spend (exclude unfunded DRAFT campaigns and refunded unspent escrow)
        $campaignStats = Campaign::query()
            ->where('status', '!=', CampaignStatus::DRAFT->value)
            ->selectRaw('COALESCE(SUM(budget), 0) as total_committed')
            ->selectRaw('COALESCE(SUM(remaining_budget), 0) as remaining_escrow')
            ->selectRaw('COALESCE(SUM(refunded_amount), 0) as total_refunded')
            ->selectRaw('COALESCE(SUM(CASE WHEN status = ? THEN 1 ELSE 0 END), 0) as active_count', [CampaignStatus::ACTIVE->value])
            ->first();

        $totalCommittedBudget = (float) ($campaignStats->total_committed ?? 0);
        $remainingEscrowBudget = (float) ($campaignStats->remaining_escrow ?? 0);
        $totalRefundedBudget = (float) ($campaignStats->total_refunded ?? 0);
        $consumedAdSpend = max(0.0, $totalCommittedBudget - $remainingEscrowBudget - $totalRefundedBudget);
        $activeCampaignsCount = (int) ($campaignStats->active_count ?? 0);

        // 2. Viewer Ledger & Disbursement
        $totalViewerRewards = (float) WalletLedger::query()
            ->where('type', LedgerEntryType::CREDIT_REWARD)
            ->sum('amount');

        $payoutStats = WithdrawalRequest::query()
            ->selectRaw('COALESCE(SUM(CASE WHEN status = ? THEN amount ELSE 0 END), 0) as total_disbursed', [WithdrawalStatus::COMPLETED->value])
            ->selectRaw('COALESCE(SUM(CASE WHEN status = ? THEN amount ELSE 0 END), 0) as pending_disbursements', [WithdrawalStatus::PENDING->value])
            ->first();

        $totalDisbursed = (float) ($payoutStats->total_disbursed ?? 0);
        $pendingDisbursements = (float) ($payoutStats->pending_disbursements ?? 0);

        // 3. Platform Gross Profit & Margins
        $grossProfit = max(0.0, $consumedAdSpend - $totalViewerRewards);
        $marginPercentage = $consumedAdSpend > 0.0
            ? round(($grossProfit / $consumedAdSpend) * 100, 2)
            : 0.0;

        // 4. Global Anti-Fraud & Attention Telemetry
        $interactionStats = AdInteraction::query()
            ->selectRaw('COUNT(*) as total_views')
            ->selectRaw('COALESCE(SUM(CASE WHEN completed = true THEN 1 ELSE 0 END), 0) as completed_views')
            ->selectRaw('COALESCE(SUM(CASE WHEN quiz_passed = true THEN 1 ELSE 0 END), 0) as quiz_passed_count')
            ->first();

        $totalViews = (int) ($interactionStats->total_views ?? 0);
        $completedViews = (int) ($interactionStats->completed_views ?? 0);
        $quizPassedCount = (int) ($interactionStats->quiz_passed_count ?? 0);

        $overallComprehension = $completedViews > 0
            ? round(($quizPassedCount / $completedViews) * 100, 1)
            : 0.0;

        $attentionScore = $totalViews > 0
            ? round(($completedViews / $totalViews) * 100, 1)
            : 100.0;

        $blockedSkips = AdInteraction::query()
            ->withTelemetryViolation()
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
                'total_refunded_escrow' => $totalRefundedBudget,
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
