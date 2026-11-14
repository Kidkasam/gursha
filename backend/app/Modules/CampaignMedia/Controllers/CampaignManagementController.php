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
        $result = $action->execute($request->validated(), $request->user()->id);

        return response()->json([
            'message'           => 'Campaign created in Draft status. Complete payment to activate.',
            'data'              => new CampaignResource($result['campaign']),
            'checkout_url'      => $result['checkout_url'],
            'deposit_id'        => $result['deposit']->id,
            'deposit_reference' => $result['deposit']->reference,
        ], 201);
    }

    public function topUp(TopUpCampaignBudgetRequest $request, TopUpCampaignBudgetAction $action): JsonResponse
    {
        $money = new Money((float) $request->validated('amount'));
        $advertiserId = $request->user()->isAdmin() ? null : (int) $request->user()->id;

        $result = $action->execute((int) $request->validated('campaign_id'), $money, $advertiserId);

        return response()->json([
            'message'           => 'Top-up checkout session created. Complete payment to credit budget.',
            'data'              => new CampaignResource($result['campaign']),
            'checkout_url'      => $result['checkout_url'],
            'deposit_id'        => $result['deposit']->id,
            'deposit_reference' => $result['deposit']->reference,
        ], 200);
    }
}
