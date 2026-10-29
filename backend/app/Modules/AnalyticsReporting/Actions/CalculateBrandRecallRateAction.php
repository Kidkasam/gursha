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
        $completedViews = AdInteraction::query()
            ->where('campaign_id', $campaignId)
            ->where('completed', true)
            ->count();

        if ($completedViews === 0) {
            return 0.0;
        }

        $quizPassedCount = AdInteraction::query()
            ->where('campaign_id', $campaignId)
            ->where('quiz_passed', true)
            ->count();

        return round(($quizPassedCount / $completedViews) * 100, 2);
    }

    /**
     * Compute comprehensive attention, completion, and antifraud metrics for a campaign.
     */
    public function getDetailedMetrics(int $campaignId): array
    {
        $interactions = AdInteraction::query()
            ->where('campaign_id', $campaignId)
            ->get();

        $totalViews = $interactions->count();
        $completedViews = $interactions->where('completed', true)->count();
        $quizPassedCount = $interactions->where('quiz_passed', true)->count();

        $recallRate = $completedViews > 0
            ? round(($quizPassedCount / $completedViews) * 100, 2)
            : 0.0;

        // Attention score based on watch completion ratio
        $attentionScore = $totalViews > 0
            ? round(($completedViews / $totalViews) * 100, 1)
            : 100.0;

        // Count telemetry scrub violations or excessive tab blur events
        $blockedSkips = $interactions->filter(function ($item) {
            $flags = $item->telemetry_flags ?? [];
            return !empty($flags['seek_violation']) || !empty($flags['excessive_blur']);
        })->count();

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
