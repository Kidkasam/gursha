<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\DTOs;

final readonly class AnalyticsMetricsDTO
{
    public function __construct(
        public int $totalViews,
        public int $completedViews,
        public int $quizPassedCount,
        public float $brandRecallRate,
        public float $attentionScore,
        public int $blockedSkipsCount,
        public array $sentimentScores,
        public array $demographicsBreakdown,
        public array $timeSeries = []
    ) {}

    public function toArray(): array
    {
        return [
            'total_views' => $this->totalViews,
            'completed_views' => $this->completedViews,
            'quiz_passed_count' => $this->quizPassedCount,
            'brand_recall_rate' => $this->brandRecallRate,
            'attention_score' => $this->attentionScore,
            'blocked_skips' => $this->blockedSkipsCount,
            'sentiment' => $this->sentimentScores,
            'demographics' => $this->demographicsBreakdown,
            'time_series' => $this->timeSeries,
        ];
    }
}
