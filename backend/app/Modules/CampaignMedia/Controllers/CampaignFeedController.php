<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\FetchEligibleCampaignsAction;
use App\Modules\CampaignMedia\Resources\CampaignResource;
use App\Shared\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignFeedController extends Controller
{
    public function index(Request $request, FetchEligibleCampaignsAction $action): JsonResponse
    {
        $perPage = ApiPagination::resolvePerPage($request);
        $paginator = $action->execute($request->user()?->id, $perPage);

        return response()->json([
            'message' => 'Feed fetched successfully.',
            'count' => $paginator->count(),
            'data' => CampaignResource::collection($paginator->items()),
            'meta' => ApiPagination::meta($paginator),
        ], 200);
    }
}
