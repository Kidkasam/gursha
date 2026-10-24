<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\FetchEligibleCampaignsAction;
use App\Modules\CampaignMedia\Resources\CampaignResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignFeedController extends Controller
{
    public function index(Request $request, FetchEligibleCampaignsAction $action): JsonResponse
    {
        $campaigns = $action->execute($request->user()?->id);

        return response()->json([
            'message' => 'Feed fetched successfully.',
            'count'   => $campaigns->count(),
            'data'    => CampaignResource::collection($campaigns),
        ], 200);
    }
}
