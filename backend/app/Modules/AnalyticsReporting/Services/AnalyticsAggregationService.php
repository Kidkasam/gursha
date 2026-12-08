<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Services;

use App\Modules\AnalyticsReporting\Actions\AggregateSurveySentimentAction;
use App\Modules\AnalyticsReporting\Actions\CalculateBrandRecallRateAction;
use App\Modules\AnalyticsReporting\Actions\CompilePlatformFinancialsAction;
use App\Modules\AnalyticsReporting\Contracts\AnalyticsAggregationInterface;
use App\Modules\AnalyticsReporting\DTOs\AnalyticsMetricsDTO;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;

class AnalyticsAggregationService implements AnalyticsAggregationInterface
{
    public function __construct(
        protected CalculateBrandRecallRateAction $recallAction,
        protected AggregateSurveySentimentAction $sentimentAction,
        protected CompilePlatformFinancialsAction $financialsAction
    ) {}

    public function getMetrics(int $campaignId): AnalyticsMetricsDTO
    {
        $detailed = $this->recallAction->getDetailedMetrics($campaignId);
        $sentiment = $this->sentimentAction->execute($campaignId);

        $cityCounts = SurveyResponse::query()
            ->where('campaign_id', $campaignId)
            ->join('users', 'survey_responses.user_id', '=', 'users.id')
            ->whereNotNull('users.city')
            ->selectRaw('users.city, COUNT(*) as count')
            ->groupBy('users.city')
            ->pluck('count', 'city')
            ->toArray();

        return new AnalyticsMetricsDTO(
            totalViews: (int) $detailed['total_views'],
            completedViews: (int) $detailed['completed_views'],
            quizPassedCount: (int) $detailed['quiz_passed_count'],
            brandRecallRate: (float) $detailed['brand_recall_rate'],
            attentionScore: (float) $detailed['attention_score'],
            blockedSkipsCount: (int) $detailed['blocked_skips'],
            sentimentScores: $sentiment,
            demographicsBreakdown: [
                'cities' => $cityCounts,
            ]
        );
    }

    public function getPlatformOverview(): array
    {
        return $this->financialsAction->execute();
    }
}
