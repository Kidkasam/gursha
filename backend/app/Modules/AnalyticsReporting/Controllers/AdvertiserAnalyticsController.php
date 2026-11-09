<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\AggregateSurveySentimentAction;
use App\Modules\AnalyticsReporting\Actions\CalculateBrandRecallRateAction;
use App\Modules\AnalyticsReporting\DTOs\AnalyticsMetricsDTO;
use App\Modules\AnalyticsReporting\Resources\AnalyticsReportResource;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdvertiserAnalyticsController extends Controller
{
    /**
     * GET /api/analytics/campaign/{id}
     * Returns recall rates, sentiment pie breakdowns, attention telemetry, and viewer demographics.
     */
    public function show(
        Request $request,
        int $campaignId,
        CalculateBrandRecallRateAction $recallAction,
        AggregateSurveySentimentAction $sentimentAction
    ): JsonResponse {
        $campaign = Campaign::findOrFail($campaignId);
        $user = $request->user();

        // BOLA check: Only the owning advertiser or system administrator can inspect campaign analytics
        if (! $user->isAdmin() && $campaign->advertiser_id !== $user->id) {
            return response()->json([
                'message' => 'Unauthorized access to campaign analytics.',
            ], 403);
        }

        $detailed = $recallAction->getDetailedMetrics($campaign->id);
        $sentiment = $sentimentAction->execute($campaign->id);

        // Demographic breakdown of survey respondents
        $cityCounts = SurveyResponse::query()
            ->where('campaign_id', $campaign->id)
            ->join('users', 'survey_responses.user_id', '=', 'users.id')
            ->whereNotNull('users.city')
            ->selectRaw('users.city, COUNT(*) as count')
            ->groupBy('users.city')
            ->pluck('count', 'city')
            ->toArray();

        $dto = new AnalyticsMetricsDTO(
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

        return response()->json([
            'data' => new AnalyticsReportResource($dto),
        ]);
    }
}
