<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\CreateCampaignAction;
use App\Modules\CampaignMedia\Actions\TopUpCampaignBudgetAction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Requests\CreateCampaignRequest;
use App\Modules\CampaignMedia\Requests\TopUpCampaignBudgetRequest;
use App\Modules\CampaignMedia\Resources\CampaignResource;
use App\Shared\Enums\CampaignStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignManagementController extends Controller
{
    /**
     * GET /api/campaigns/manage
     * Admin receives all campaigns across statuses; Advertisers receive only their own campaigns.
     */
    public function manage(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Campaign::query()
            ->with('advertiser:id,name')
            ->withCount('adInteractions')
            ->latest('id');

        if (! $user->isAdmin()) {
            $query->where('advertiser_id', $user->id);
        }

        $campaigns = $query->get();

        return response()->json([
            'message' => 'Managed campaigns retrieved successfully.',
            'count'   => $campaigns->count(),
            'data'    => CampaignResource::collection($campaigns),
        ], 200);
    }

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

    /**
     * PATCH /api/campaigns/{id}/status
     * Allows Admin or owning Advertiser to pause or resume an active campaign.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:active,paused'],
        ]);

        $campaign = Campaign::with('advertiser:id,name')->withCount('adInteractions')->findOrFail($id);
        $user = $request->user();

        if (! $user->isAdmin() && (int) $campaign->advertiser_id !== (int) $user->id) {
            return response()->json([
                'message' => 'Unauthorized to modify this campaign status.',
            ], 403);
        }

        if ($validated['status'] === CampaignStatus::ACTIVE->value && (float) $campaign->remaining_budget <= 0) {
            return response()->json([
                'message' => 'Top up escrow budget before activating a depleted campaign.',
            ], 422);
        }

        $campaign->update([
            'status' => CampaignStatus::from($validated['status']),
        ]);

        return response()->json([
            'message' => 'Campaign status updated.',
            'data'    => new CampaignResource($campaign->fresh(['advertiser:id,name'])->loadCount('adInteractions')),
        ], 200);
    }
}
