<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\CreateCampaignAction;
use App\Modules\CampaignMedia\Actions\TopUpCampaignBudgetAction;
use App\Modules\CampaignMedia\Requests\CreateCampaignRequest;
use App\Modules\CampaignMedia\Requests\TopUpCampaignBudgetRequest;
use App\Modules\CampaignMedia\Resources\CampaignResource;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\JsonResponse;

class CampaignManagementController extends Controller
{
    public function store(CreateCampaignRequest $request, CreateCampaignAction $action): JsonResponse
    {
        $campaign = $action->execute($request->validated(), $request->user()->id);
        return response()->json([
            'message' => "Campaign created successfully",
            'data' => new CampaignResource($campaign),
        ], 201);
    }

    public function topUp(TopUpCampaignBudgetRequest $request, TopUpCampaignBudgetAction $action): JsonResponse
    {
        $money = new Money((float) $request->validated('amount'));
        $advertiserId = $request->user()->isAdmin() ? null : (int) $request->user()->id;

        $campaign = $action->execute((int) $request->validated('campaign_id'), $money, $advertiserId);

        return response()->json([
            'message' => "Campaign budget topped up successfully",
            'data' => new CampaignResource($campaign),
        ], 200);
    }
}
