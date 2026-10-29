<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\Enums\WithdrawalStatus;

class CompilePlatformFinancialsAction
{
    /**
     * Compute platform-wide margins, advertiser spend, viewer rewards, and antifraud telemetry.
     *
     * @return array<string, mixed>
     */
    public function execute(): array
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

        // Blocked skips / tab blurs
        $blockedSkips = AdInteraction::query()
            ->whereNotNull('telemetry_flags')
            ->count();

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
            ],
        ];
    }
}
