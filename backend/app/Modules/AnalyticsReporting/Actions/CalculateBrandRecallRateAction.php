<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;

class CalculateBrandRecallRateAction
{
    /**
     * Compute brand recall rate percentage for a given campaign.
     * Brand Recall % = (quiz_passed_views / completed_views) * 100
     */
    public function execute(int $campaignId): float
    {
        $stats = AdInteraction::query()
            ->where('campaign_id', $campaignId)
            ->selectRaw('COALESCE(SUM(CASE WHEN completed = true THEN 1 ELSE 0 END), 0) as completed_views')
            ->selectRaw('COALESCE(SUM(CASE WHEN quiz_passed = true THEN 1 ELSE 0 END), 0) as quiz_passed_count')
            ->first();

        $completedViews = (int) ($stats->completed_views ?? 0);

        if ($completedViews === 0) {
            return 0.0;
        }

        $quizPassedCount = (int) ($stats->quiz_passed_count ?? 0);

        return round(($quizPassedCount / $completedViews) * 100, 2);
    }

    /**
     * Compute comprehensive attention, completion, and antifraud metrics for a campaign.
     */
    public function getDetailedMetrics(int $campaignId): array
    {
        $stats = AdInteraction::query()
            ->where('campaign_id', $campaignId)
            ->selectRaw('COUNT(*) as total_views')
            ->selectRaw('COALESCE(SUM(CASE WHEN completed = true THEN 1 ELSE 0 END), 0) as completed_views')
            ->selectRaw('COALESCE(SUM(CASE WHEN quiz_passed = true THEN 1 ELSE 0 END), 0) as quiz_passed_count')
            ->first();

        $totalViews = (int) ($stats->total_views ?? 0);
        $completedViews = (int) ($stats->completed_views ?? 0);
        $quizPassedCount = (int) ($stats->quiz_passed_count ?? 0);

        $recallRate = $completedViews > 0
            ? round(($quizPassedCount / $completedViews) * 100, 2)
            : 0.0;

        // Attention score based on watch completion ratio
        $attentionScore = $totalViews > 0
            ? round(($completedViews / $totalViews) * 100, 1)
            : 100.0;

        // Count telemetry scrub violations or excessive tab blur events in bounded batches
        $blockedSkips = AdInteraction::query()
            ->where('campaign_id', $campaignId)
            ->whereNotNull('telemetry_flags')
            ->select(['id', 'telemetry_flags'])
            ->lazyById(500)
            ->filter(function ($item): bool {
                $flags = $item->telemetry_flags ?? [];

                return ! empty($flags['seek_violation']) || ! empty($flags['excessive_blur']);
            })
            ->count();

        return [
            'total_views' => $totalViews,
            'completed_views' => $completedViews,
            'quiz_passed_count' => $quizPassedCount,
            'brand_recall_rate' => $recallRate,
            'attention_score' => $attentionScore,
            'blocked_skips' => $blockedSkips,
        ];
    }
}
