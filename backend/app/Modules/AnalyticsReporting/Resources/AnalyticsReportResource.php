<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Resources;

use App\Modules\AnalyticsReporting\DTOs\AnalyticsMetricsDTO;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AnalyticsReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        if ($this->resource instanceof AnalyticsMetricsDTO) {
            return $this->resource->toArray();
        }

        if (is_array($this->resource)) {
            return [
                'total_views' => $this->resource['total_views'] ?? 0,
                'completed_views' => $this->resource['completed_views'] ?? 0,
                'quiz_passed_count' => $this->resource['quiz_passed_count'] ?? 0,
                'brand_recall_rate' => $this->resource['brand_recall_rate'] ?? 0.0,
                'attention_score' => $this->resource['attention_score'] ?? 100.0,
                'blocked_skips' => $this->resource['blocked_skips'] ?? 0,
                'sentiment' => $this->resource['sentiment'] ?? [],
                'demographics' => $this->resource['demographics'] ?? [],
                'time_series' => $this->resource['time_series'] ?? [],
                'outcomes' => $this->resource['outcomes'] ?? [],
                'watch_retention' => $this->resource['watch_retention'] ?? [],
                'financial_summary' => $this->resource['financial_summary'] ?? [],
                'recent_sessions' => $this->resource['recent_sessions'] ?? [],
            ];
        }

        return [
            'id' => $this->resource->id ?? null,
            'campaign_id' => $this->resource->campaign_id ?? null,
            'total_views' => $this->resource->total_views ?? 0,
            'completed_views' => $this->resource->completed_views ?? 0,
            'quiz_passed_count' => $this->resource->quiz_passed_count ?? 0,
            'brand_recall_rate' => $this->resource->brand_recall_rate ?? 0.0,
            'attention_score' => $this->resource->attention_score ?? 100.0,
            'blocked_skips' => $this->resource->blocked_attempts_count ?? 0,
            'sentiment' => $this->resource->sentiment_summary ?? [],
            'demographics' => $this->resource->demographics_summary ?? [],
            'financial_metrics' => $this->resource->financial_metrics ?? null,
        ];
    }
}
