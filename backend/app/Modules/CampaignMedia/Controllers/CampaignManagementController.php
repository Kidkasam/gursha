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
use App\Modules\CampaignMedia\Models\CampaignEscrowLedger;
use App\Modules\CampaignMedia\Requests\CreateCampaignRequest;
use App\Modules\CampaignMedia\Requests\TopUpCampaignBudgetRequest;
use App\Modules\CampaignMedia\Resources\CampaignResource;
use App\Modules\CampaignMedia\Services\ChapaCheckoutService;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\ApiPagination;
use App\Shared\Support\LifecycleNotifier;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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
            ->with(['advertiser:id,name,company_name,kyb_status,advertiser_verified_at', 'latestPendingDeposit'])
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
        $campaignStatus = $result['campaign']->status;
        $queuedForReview = $campaignStatus === CampaignStatus::PENDING_REVIEW;

        $message = $verifiedViaApi
            ? ($queuedForReview
                ? 'Campaign created and bank receipt verified automatically. Queued for admin content review.'
                : 'Campaign created and bank receipt verified automatically. Campaign is now active.')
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
            'queued_for_review' => $queuedForReview,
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

        $campaign = $result['campaign']?->load('advertiser:id,name,company_name,kyb_status,advertiser_verified_at')->loadCount('adInteractions');

        return response()->json([
            'message' => $result['message'],
            'already_completed' => $result['already_completed'],
            'queued_for_review' => $campaign?->status === CampaignStatus::PENDING_REVIEW,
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

        $campaign = Campaign::with('advertiser:id,name,company_name,kyb_status,advertiser_verified_at')->withCount('adInteractions')->findOrFail($id);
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

        if ($campaign->status === CampaignStatus::PENDING_REVIEW) {
            return response()->json([
                'message' => 'Pending review campaigns require administrator content approval.',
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
            'data' => new CampaignResource($campaign->fresh(['advertiser:id,name,company_name,kyb_status,advertiser_verified_at'])->loadCount('adInteractions')),
        ], 200);
    }

    /**
     * POST /api/campaigns/{id}/review
     * Admin pre-publish content review for funded campaigns submitted by unverified advertisers.
     */
    public function review(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        if (! $user || ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Only administrators can approve or reject pending ad reviews.',
            ], 403);
        }

        $validated = $request->validate([
            'action' => ['required', 'string', 'in:approve,reject'],
            'reason' => ['required_if:action,reject', 'nullable', 'string', 'min:4', 'max:255'],
        ]);

        $action = $validated['action'];
        $note = trim((string) ($validated['reason'] ?? ''));

        $outcome = DB::transaction(function () use ($id, $user, $action, $note, $request): array {
            $locked = Campaign::query()
                ->with('advertiser')
                ->where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== CampaignStatus::PENDING_REVIEW) {
                return [
                    'ok' => false,
                    'status' => 422,
                    'message' => 'Only campaigns awaiting review can be approved or rejected.',
                ];
            }

            if ($action === 'approve') {
                if ((float) $locked->remaining_budget <= 0) {
                    return [
                        'ok' => false,
                        'status' => 422,
                        'message' => 'Cannot publish a campaign with zero escrow budget.',
                    ];
                }

                $reviewNote = $note !== '' ? $note : 'Approved by platform moderator.';

                $locked->update([
                    'status' => CampaignStatus::ACTIVE,
                    'reviewed_by' => $user->id,
                    'reviewed_at' => now(),
                    'review_note' => $reviewNote,
                ]);

                AuditLogger::record(
                    action: 'CAMPAIGN_APPROVED',
                    targetType: Campaign::class,
                    targetId: $locked->id,
                    payload: [
                        'title' => $locked->title,
                        'advertiser_id' => $locked->advertiser_id,
                        'review_note' => $reviewNote,
                    ],
                    request: $request
                );

                $advertiser = $locked->advertiser;
                $title = (string) $locked->title;
                $budgetEtb = number_format((float) $locked->budget, 2);
                $rewardEtb = number_format((float) $locked->reward_per_view, 2);

                DB::afterCommit(static function () use ($advertiser, $title, $budgetEtb, $rewardEtb): void {
                    LifecycleNotifier::notifyIfEmailVerified(
                        $advertiser,
                        PlatformEventNotification::campaignActivated($title, $budgetEtb, $rewardEtb)
                    );
                });

                return [
                    'ok' => true,
                    'message' => 'Campaign approved and published to the live feed.',
                    'campaign' => $locked,
                ];
            }

            $unspentMoney = Money::fromETB(max(0.0, (float) $locked->remaining_budget));
            $alreadyRefunded = Money::fromETB(max(0.0, (float) ($locked->refunded_amount ?? 0)));
            $totalRefunded = $alreadyRefunded->add($unspentMoney)->toDecimal();

            $locked->update([
                'status' => CampaignStatus::COMPLETED,
                'remaining_budget' => 0.00,
                'refunded_amount' => $totalRefunded,
                'completed_at' => $locked->completed_at ?? now(),
                'closed_at' => now(),
                'closure_reason' => "Rejected during ad review: {$note}",
                'reviewed_by' => $user->id,
                'reviewed_at' => now(),
                'review_note' => $note,
            ]);

            if ($unspentMoney->isPositive()) {
                CampaignEscrowLedger::firstOrCreate(
                    ['reference' => 'REF-CAMP-' . $locked->id],
                    [
                        'campaign_id' => $locked->id,
                        'advertiser_id' => $locked->advertiser_id,
                        'type' => CampaignEscrowLedger::TYPE_REFUND,
                        'amount' => $unspentMoney->toDecimal(),
                        'currency' => 'ETB',
                        'description' => "Rejected during ad review: {$note}",
                    ]
                );
            }

            $locked->deposits()
                ->where('status', 'pending')
                ->update([
                    'status' => 'failed',
                    'admin_note' => 'Automatically cancelled when campaign was rejected during ad review.',
                ]);

            AuditLogger::record(
                action: 'CAMPAIGN_REJECTED',
                targetType: Campaign::class,
                targetId: $locked->id,
                payload: [
                    'title' => $locked->title,
                    'advertiser_id' => $locked->advertiser_id,
                    'refunded_amount' => $unspentMoney->toDecimal(),
                    'reason' => $note,
                ],
                request: $request
            );

            $advertiser = $locked->advertiser;
            $title = (string) $locked->title;
            $refundedEtb = number_format($unspentMoney->amount, 2);

            DB::afterCommit(static function () use ($advertiser, $title, $refundedEtb, $note): void {
                LifecycleNotifier::notifyIfEmailVerified(
                    $advertiser,
                    PlatformEventNotification::campaignRejected($title, $refundedEtb, $note)
                );
            });

            return [
                'ok' => true,
                'message' => 'Campaign rejected during ad review and escrow reconciled cleanly.',
                'campaign' => $locked,
            ];
        });

        if (! $outcome['ok']) {
            return response()->json([
                'message' => $outcome['message'],
            ], $outcome['status']);
        }

        /** @var Campaign $campaign */
        $campaign = $outcome['campaign']->fresh(['advertiser:id,name,company_name,kyb_status,advertiser_verified_at'])->loadCount('adInteractions');

        return response()->json([
            'message' => $outcome['message'],
            'data' => new CampaignResource($campaign),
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
