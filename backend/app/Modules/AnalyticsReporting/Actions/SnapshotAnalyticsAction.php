<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AnalyticsReporting\Models\AnalyticsReport;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use Illuminate\Support\Facades\DB;

/**
 * Persists daily pre-computed platform and campaign analytics snapshots into analytics_reports.
 */
class SnapshotAnalyticsAction
{
    public function __construct(
        private readonly CompilePlatformFinancialsAction $platformAction = new CompilePlatformFinancialsAction,
        private readonly CalculateBrandRecallRateAction $recallAction = new CalculateBrandRecallRateAction,
        private readonly AggregateSurveySentimentAction $sentimentAction = new AggregateSurveySentimentAction,
        private readonly CompileAudienceDemographicsAction $audienceAction = new CompileAudienceDemographicsAction
    ) {}

    /**
     * @return array{platform_report_id: int, campaign_reports_count: int}
     */
    public function execute(int $days = 30): array
    {
        return DB::transaction(function () use ($days): array {
            $platform = $this->platformAction->execute($days, fresh: true);
            $telemetry = $platform['telemetry'] ?? [];

            $platformReport = AnalyticsReport::create([
                'campaign_id' => null,
                'total_views' => (int) ($telemetry['total_views'] ?? 0),
                'completed_views' => (int) ($telemetry['completed_views'] ?? 0),
                'quiz_passed_count' => (int) ($telemetry['quiz_passed_count'] ?? 0),
                'brand_recall_rate' => (float) ($telemetry['overall_comprehension'] ?? 0.0),
                'attention_score' => (float) ($telemetry['attention_score'] ?? 100.0),
                'blocked_attempts_count' => (int) ($telemetry['blocked_skips'] ?? 0),
                'sentiment_summary' => null,
                'demographics_summary' => $telemetry['demographics'] ?? null,
                'financial_metrics' => $platform['financials'] ?? null,
            ]);

            $campaignReportsCount = 0;

            Campaign::query()
                ->whereIn('status', [
                    CampaignStatus::ACTIVE->value,
                    CampaignStatus::PAUSED->value,
                    CampaignStatus::DEPLETED->value,
                    CampaignStatus::COMPLETED->value,
                ])
                ->orderBy('id')
                ->chunkById(50, function ($campaigns) use (&$campaignReportsCount): void {
                    foreach ($campaigns as $campaign) {
                        $detailed = $this->recallAction->getDetailedMetrics($campaign->id);
                        $sentiment = $this->sentimentAction->execute($campaign->id);
                        $audience = $this->audienceAction->execute($campaign);

                        AnalyticsReport::create([
                            'campaign_id' => $campaign->id,
                            'total_views' => (int) ($detailed['total_views'] ?? 0),
                            'completed_views' => (int) ($detailed['completed_views'] ?? 0),
                            'quiz_passed_count' => (int) ($detailed['quiz_passed_count'] ?? 0),
                            'brand_recall_rate' => (float) ($detailed['brand_recall_rate'] ?? 0.0),
                            'attention_score' => (float) ($detailed['attention_score'] ?? 100.0),
                            'blocked_attempts_count' => (int) ($detailed['blocked_skips'] ?? 0),
                            'sentiment_summary' => $sentiment,
                            'demographics_summary' => $audience['demographics'] ?? null,
                            'financial_metrics' => $audience['financial_summary'] ?? null,
                        ]);

                        $campaignReportsCount++;
                    }
                });

            return [
                'platform_report_id' => $platformReport->id,
                'campaign_reports_count' => $campaignReportsCount,
            ];
        });
    }
}
