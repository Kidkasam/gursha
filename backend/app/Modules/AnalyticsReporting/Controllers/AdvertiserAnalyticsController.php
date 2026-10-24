<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\CalculateBrandRecallRateAction;
use App\Modules\AnalyticsReporting\Actions\AggregateSurveySentimentAction;
use Illuminate\Http\JsonResponse;

class AdvertiserAnalyticsController extends Controller
{
    public function show(
        int $campaignId,
        CalculateBrandRecallRateAction $recallAction,
        AggregateSurveySentimentAction $sentimentAction
    ): JsonResponse {
        // TODO: Return advertiser metrics
        return response()->json([]);
    }
}
