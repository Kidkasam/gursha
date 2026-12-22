<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\AggregateSurveySentimentAction;
use App\Modules\AnalyticsReporting\Actions\BuildTimeSeriesAction;
use App\Modules\AnalyticsReporting\Actions\CalculateBrandRecallRateAction;
use App\Modules\AnalyticsReporting\Actions\CompileAudienceDemographicsAction;
use App\Modules\AnalyticsReporting\DTOs\AnalyticsMetricsDTO;
use App\Modules\AnalyticsReporting\Resources\AnalyticsReportResource;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdvertiserAnalyticsController extends Controller
{
    /**
     * GET /api/analytics/campaign/{id}?days=30
     * Returns recall rates, sentiment, viewer age/gender/city breakdowns, outcomes
     * (succeeded vs failed), watch retention, escrow ROI savings, and recent session logs.
     */
    public function show(
        Request $request,
        int $campaignId,
        CalculateBrandRecallRateAction $recallAction,
        AggregateSurveySentimentAction $sentimentAction,
        BuildTimeSeriesAction $timeSeriesAction,
        CompileAudienceDemographicsAction $audienceAction
    ): JsonResponse {
        $campaign = Campaign::findOrFail($campaignId);
        $user = $request->user();

        // BOLA check: Only the owning advertiser or system administrator can inspect campaign analytics
        if (! $user->isAdmin() && (int) $campaign->advertiser_id !== (int) $user->id) {
            return response()->json([
                'message' => 'Unauthorized access to campaign analytics.',
            ], 403);
        }

        $days = (int) $request->query('days', 30);
        $detailed = $recallAction->getDetailedMetrics($campaign->id);
        $sentiment = $sentimentAction->execute($campaign->id);
        $audience = $audienceAction->execute($campaign);

        // Preserve SurveyResponse city precedence when survey cities are recorded, keeping breakdown rich
        $surveyCityCounts = SurveyResponse::query()
            ->where('campaign_id', $campaign->id)
            ->join('users', 'survey_responses.user_id', '=', 'users.id')
            ->whereNotNull('users.city')
            ->selectRaw('users.city, COUNT(*) as count')
            ->groupBy('users.city')
            ->pluck('count', 'city')
            ->toArray();

        $demographics = $audience['demographics'];
        if (! empty($surveyCityCounts) && empty($demographics['cities'])) {
            $demographics['cities'] = $surveyCityCounts;
        }

        $timeSeries = $timeSeriesAction->execute(
            $days,
            (int) $campaign->id,
            (float) $campaign->reward_per_view
        );

        $dto = new AnalyticsMetricsDTO(
            totalViews: (int) $detailed['total_views'],
            completedViews: (int) $detailed['completed_views'],
            quizPassedCount: (int) $detailed['quiz_passed_count'],
            brandRecallRate: (float) $detailed['brand_recall_rate'],
            attentionScore: (float) $detailed['attention_score'],
            blockedSkipsCount: (int) $detailed['blocked_skips'],
            sentimentScores: $sentiment,
            demographicsBreakdown: $demographics,
            timeSeries: $timeSeries,
            outcomes: $audience['outcomes'],
            watchRetention: $audience['watch_retention'],
            financialSummary: $audience['financial_summary'],
            recentSessions: $audience['recent_sessions']
        );

        return response()->json([
            'data' => new AnalyticsReportResource($dto),
        ]);
    }
}
