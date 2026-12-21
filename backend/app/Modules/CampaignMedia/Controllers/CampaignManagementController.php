<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\CloseCampaignAction;
use App\Modules\CampaignMedia\Actions\CreateCampaignAction;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Actions\TopUpCampaignBudgetAction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\CampaignMedia\Requests\CreateCampaignRequest;
use App\Modules\CampaignMedia\Requests\TopUpCampaignBudgetRequest;
use App\Modules\CampaignMedia\Resources\CampaignResource;
use App\Modules\CampaignMedia\Services\ChapaCheckoutService;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Support\ApiPagination;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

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
            ->with(['advertiser:id,name', 'latestPendingDeposit'])
            ->withCount('adInteractions')
            ->latest('id');

        if (! $user->isAdmin()) {
            $query->where('advertiser_id', $user->id);
        }

        $perPage = ApiPagination::resolvePerPage($request);
        $paginator = $query->paginate($perPage);

        return response()->json([
            'message' => 'Managed campaigns retrieved successfully.',
            'count' => $paginator->count(),
            'data' => CampaignResource::collection($paginator->items()),
            'meta' => ApiPagination::meta($paginator),
        ], 200);
    }

    public function store(CreateCampaignRequest $request, CreateCampaignAction $action): JsonResponse
    {
        try {
            $result = $action->execute($request->validated(), $request->user()->id);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $deposit = $result['deposit'];
        $verifiedViaApi = (bool) ($result['verified_via_api'] ?? false);
        $isManualBank = $deposit->gateway === 'manual_bank';

        $message = $verifiedViaApi
            ? 'Campaign created and bank receipt verified automatically. Campaign is now active.'
            : ($isManualBank
                ? 'Campaign created in Draft status. Transfer proof queued for admin verification.'
                : 'Campaign created in Draft status. Complete payment to activate.');

        return response()->json([
            'message' => $message,
            'data' => new CampaignResource($result['campaign']),
            'checkout_url' => $result['checkout_url'],
            'is_mock' => str_contains((string) $result['checkout_url'], 'mock_checkout=1'),
            'payment_method' => $deposit->gateway,
            'bank_provider' => $deposit->bank_provider,
            'verified_via_api' => $verifiedViaApi,
            'verification_status' => $result['verification_status'] ?? null,
            'verification_message' => $result['verification_message'] ?? null,
            'requires_manual_approval' => $isManualBank && ! $deposit->isCompleted(),
            'deposit_id' => $deposit->id,
            'deposit_reference' => $deposit->reference,
        ], 201);
    }

    public function topUp(TopUpCampaignBudgetRequest $request, TopUpCampaignBudgetAction $action): JsonResponse
    {
        $validated = $request->validated();
        $money = new Money((float) $validated['amount']);
        $advertiserId = $request->user()->isAdmin() ? null : (int) $request->user()->id;

        try {
            $result = $action->execute(
                campaignId: (int) $validated['campaign_id'],
                amount: $money,
                advertiserId: $advertiserId,
                paymentMethod: (string) ($validated['payment_method'] ?? 'chapa'),
                bankReference: $validated['bank_reference'] ?? null,
                proofNote: $validated['proof_note'] ?? null,
                bankProvider: $validated['bank_provider'] ?? null
            );
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $deposit = $result['deposit'];
        $verifiedViaApi = (bool) ($result['verified_via_api'] ?? false);
        $isManualBank = $deposit->gateway === 'manual_bank';

        $message = $verifiedViaApi
            ? 'Top-up transfer verified automatically and campaign budget credited.'
            : ($isManualBank
                ? 'Top-up transfer proof recorded cleanly and awaiting admin verification.'
                : 'Top-up checkout session created. Complete payment to credit budget.');

        return response()->json([
            'message' => $message,
            'data' => new CampaignResource($result['campaign']),
            'checkout_url' => $result['checkout_url'],
            'is_mock' => str_contains((string) $result['checkout_url'], 'mock_checkout=1'),
            'payment_method' => $deposit->gateway,
            'bank_provider' => $deposit->bank_provider,
            'verified_via_api' => $verifiedViaApi,
            'verification_status' => $result['verification_status'] ?? null,
            'verification_message' => $result['verification_message'] ?? null,
            'requires_manual_approval' => $isManualBank && ! $deposit->isCompleted(),
            'deposit_id' => $deposit->id,
            'deposit_reference' => $deposit->reference,
        ], 200);
    }

    /**
     * POST /api/campaigns/deposits/{reference}/verify
     * Actively checks Chapa /transaction/verify and activates the campaign on success.
     */
    public function verifyDeposit(
        string $reference,
        Request $request,
        ChapaCheckoutService $chapaCheckout,
        FinalizeCampaignDepositAction $finalizer
    ): JsonResponse {
        $deposit = CampaignDeposit::where('reference', $reference)->firstOrFail();
        $user = $request->user();

        if (! $user->isAdmin() && (int) $deposit->advertiser_id !== (int) $user->id) {
            return response()->json([
                'message' => 'Unauthorized to verify this campaign deposit.',
            ], 403);
        }

        if ($deposit->gateway === 'manual_bank' && $deposit->status === 'pending') {
            return response()->json([
                'message' => 'Manual bank transfer proof is pending admin verification.',
                'status' => 'pending',
            ], 422);
        }

        $result = $chapaCheckout->verifyDeposit($deposit, $finalizer);

        if (! $result['verified']) {
            return response()->json([
                'message' => $result['message'],
                'status' => $result['status'],
            ], 422);
        }

        $campaign = $result['campaign']?->load('advertiser:id,name')->loadCount('adInteractions');

        return response()->json([
            'message' => $result['message'],
            'already_completed' => $result['already_completed'],
            'data' => $campaign ? new CampaignResource($campaign) : null,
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

        if ($campaign->status === CampaignStatus::COMPLETED) {
            return response()->json([
                'message' => 'Closed campaigns cannot be reopened.',
            ], 422);
        }

        if ($campaign->status === CampaignStatus::DRAFT && $validated['status'] === CampaignStatus::ACTIVE->value) {
            return response()->json([
                'message' => 'Complete escrow payment or verification before activating a draft campaign.',
            ], 422);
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
            'data' => new CampaignResource($campaign->fresh(['advertiser:id,name'])->loadCount('adInteractions')),
        ], 200);
    }

    /**
     * POST /api/campaigns/{id}/close
     * Permanently closes a campaign and reconciles any remaining unspent escrow.
     */
    public function close(Request $request, int $id, CloseCampaignAction $action): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $campaign = Campaign::findOrFail($id);
        $user = $request->user();

        if (! $user->isAdmin() && (int) $campaign->advertiser_id !== (int) $user->id) {
            return response()->json([
                'message' => 'Unauthorized to close this campaign.',
            ], 403);
        }

        $result = $action->execute(
            campaign: $campaign,
            reason: (string) ($validated['reason'] ?? ($user->isAdmin() ? 'Closed by administrator.' : 'Closed by advertiser.')),
            request: $request
        );

        if ($result['already_closed']) {
            return response()->json([
                'message' => 'Campaign was already closed cleanly.',
                'refunded_amount' => $result['refunded_amount'],
                'data' => new CampaignResource($result['campaign']),
            ], 200);
        }

        return response()->json([
            'message' => 'Campaign closed and unspent escrow reconciled cleanly.',
            'refunded_amount' => $result['refunded_amount'],
            'data' => new CampaignResource($result['campaign']),
        ], 200);
    }
}
