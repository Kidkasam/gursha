<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\CreateCampaignAction;
use App\Modules\CampaignMedia\Actions\TopUpCampaignBudgetAction;
use App\Modules\CampaignMedia\Requests\CreateCampaignRequest;
use App\Modules\CampaignMedia\Requests\TopUpCampaignBudgetRequest;
use App\Modules\CampaignMedia\Resources\CampaignResource;
use Illuminate\Http\JsonResponse;

class CampaignManagementController extends Controller
{
    public function store(CreateCampaignRequest $request, CreateCampaignAction $action): JsonResponse
    {
        // TODO: Create campaign
        return response()->json([]);
    }

    public function topUp(TopUpCampaignBudgetRequest $request, TopUpCampaignBudgetAction $action): JsonResponse
    {
        // TODO: Top-up campaign budget
        return response()->json([]);
    }
}
