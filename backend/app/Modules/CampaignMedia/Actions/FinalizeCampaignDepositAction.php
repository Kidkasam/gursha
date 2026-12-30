<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\CampaignMedia\Models\CampaignEscrowLedger;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\LifecycleNotifier;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;

/**
 * Atomically marks a pending campaign deposit completed, credits the campaign
 * escrow budget, and transitions DRAFT/DEPLETED campaigns to ACTIVE.
 */
class FinalizeCampaignDepositAction
{
    public const OUTCOME_APPLIED = 'applied';

    public const OUTCOME_ALREADY_COMPLETED = 'already_completed';

    public const OUTCOME_HELD_FOR_MANUAL_REFUND = 'held_for_manual_refund';

    public const OUTCOME_FAILED_OR_CANCELLED = 'failed_or_cancelled';

    public function execute(
        CampaignDeposit $deposit,
        ?string $gatewayReference = null,
        bool $allowLateClosedWebhook = false
    ): bool {
        return $this->executeWithOutcome($deposit, $gatewayReference, $allowLateClosedWebhook) === self::OUTCOME_APPLIED;
    }

    public function executeWithOutcome(
        CampaignDeposit $deposit,
        ?string $gatewayReference = null,
        bool $allowLateClosedWebhook = false
    ): string {
        return DB::transaction(function () use ($deposit, $gatewayReference, $allowLateClosedWebhook): string {
            $lockedDeposit = CampaignDeposit::query()
                ->where('id', $deposit->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedDeposit->isCompleted()) {
                return self::OUTCOME_ALREADY_COMPLETED;
            }

            $depositMoney = Money::fromETB((float) $lockedDeposit->amount);
            $campaign = Campaign::lockForUpdate()->findOrFail($lockedDeposit->campaign_id);
            $campaignClosed = $campaign->status === CampaignStatus::COMPLETED || $campaign->closed_at !== null;

            // Refuse rejected/failed deposits unless an authentic paid gateway webhook settled after campaign closure cancelled pending rows.
            if ($lockedDeposit->status !== 'pending' && ! ($allowLateClosedWebhook && $campaignClosed)) {
                return self::OUTCOME_FAILED_OR_CANCELLED;
            }

            // Late-settling deposits on an already-closed campaign must never reopen or mutate closed escrow.
            if ($campaignClosed) {
                $lockedDeposit->update([
                    'status' => 'completed',
                    'gateway_reference' => $gatewayReference ?: $lockedDeposit->gateway_reference,
                    'completed_at' => now(),
                    'admin_note' => 'Settled after campaign closure; escrow held for manual refund/reassignment without mutating closed campaign budget.',
                ]);

                CampaignEscrowLedger::firstOrCreate(
                    ['reference' => 'HOLD-DEP-' . $lockedDeposit->reference],
                    [
                        'campaign_id' => $campaign->id,
                        'advertiser_id' => $campaign->advertiser_id,
                        'campaign_deposit_id' => $lockedDeposit->id,
                        'type' => CampaignEscrowLedger::TYPE_HOLD_FOR_MANUAL_REFUND,
                        'amount' => $depositMoney->toDecimal(),
                        'currency' => 'ETB',
                        'description' => 'Late gateway settlement held for manual advertiser refund after campaign closure.',
                    ]
                );

                AuditLogger::record(
                    action: 'LATE_DEPOSIT_ON_CLOSED_CAMPAIGN',
                    targetType: CampaignDeposit::class,
                    targetId: $lockedDeposit->id,
                    payload: [
                        'campaign_id' => $campaign->id,
                        'reference' => $lockedDeposit->reference,
                        'amount' => $depositMoney->toDecimal(),
                    ]
                );

                return self::OUTCOME_HELD_FOR_MANUAL_REFUND;
            }

            $lockedDeposit->update([
                'status' => 'completed',
                'gateway_reference' => $gatewayReference ?: $lockedDeposit->gateway_reference,
                'completed_at' => now(),
            ]);

            $hasPriorCompletedDeposit = $campaign->deposits()
                ->where('status', 'completed')
                ->where('id', '!=', $lockedDeposit->id)
                ->exists();

            // Draft campaigns already store their planned initial budget (`budget = initial, remaining_budget = 0`);
            // avoid double-counting on initial activation while still incrementing total budget on subsequent top-ups.
            if ($campaign->status === CampaignStatus::DRAFT && ! $hasPriorCompletedDeposit && (float) $campaign->remaining_budget <= 0) {
                $campaign->budget = $depositMoney->toDecimal();
            } else {
                $campaign->budget = Money::fromETB((float) $campaign->budget)->add($depositMoney)->toDecimal();
            }

            $campaign->remaining_budget = Money::fromETB((float) $campaign->remaining_budget)->add($depositMoney)->toDecimal();

            CampaignEscrowLedger::firstOrCreate(
                ['reference' => 'DEP-' . $lockedDeposit->reference],
                [
                    'campaign_id' => $campaign->id,
                    'advertiser_id' => $campaign->advertiser_id,
                    'campaign_deposit_id' => $lockedDeposit->id,
                    'type' => CampaignEscrowLedger::TYPE_DEPOSIT,
                    'amount' => $depositMoney->toDecimal(),
                    'currency' => 'ETB',
                    'description' => "Campaign escrow funded via {$lockedDeposit->gateway}.",
                ]
            );

            $advertiser = $campaign->advertiser()->first();
            $wasActivated = false;
            $queuedForReview = false;

            // Every newly funded DRAFT campaign requires pre-publish admin content review,
            // even for KYB-verified advertisers. Top-ups to already-approved DEPLETED campaigns
            // still reactivate automatically for KYB-verified advertisers.
            if ($campaign->status === CampaignStatus::DRAFT) {
                $campaign->status = CampaignStatus::PENDING_REVIEW;
                $queuedForReview = true;
            } elseif ($campaign->status === CampaignStatus::DEPLETED) {
                if ($advertiser !== null && $advertiser->isAdvertiserVerified()) {
                    $campaign->status = CampaignStatus::ACTIVE;
                    $wasActivated = true;
                } else {
                    $campaign->status = CampaignStatus::PENDING_REVIEW;
                    $queuedForReview = true;
                }
            }

            $campaign->save();

            if ($wasActivated || $queuedForReview) {
                $campaignTitle = (string) $campaign->title;
                $budgetEtb = number_format((float) $campaign->budget, 2);
                $rewardEtb = number_format((float) $campaign->reward_per_view, 2);

                DB::afterCommit(static function () use ($advertiser, $campaignTitle, $budgetEtb, $rewardEtb, $queuedForReview): void {
                    LifecycleNotifier::notifyIfEmailVerified(
                        $advertiser,
                        $queuedForReview
                            ? PlatformEventNotification::campaignPendingReview($campaignTitle, $budgetEtb, $rewardEtb)
                            : PlatformEventNotification::campaignActivated($campaignTitle, $budgetEtb, $rewardEtb)
                    );
                });
            }

            return self::OUTCOME_APPLIED;
        });
    }
}
