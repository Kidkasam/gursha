<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Support\LifecycleNotifier;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;

/**
 * Atomically marks a pending campaign deposit completed, credits the campaign
 * escrow budget, and transitions DRAFT/DEPLETED campaigns to ACTIVE.
 */
class FinalizeCampaignDepositAction
{
    public function execute(CampaignDeposit $deposit, ?string $gatewayReference = null): bool
    {
        return DB::transaction(function () use ($deposit, $gatewayReference): bool {
            $lockedDeposit = CampaignDeposit::query()
                ->where('id', $deposit->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedDeposit->isCompleted()) {
                return false;
            }

            $lockedDeposit->update([
                'status' => 'completed',
                'gateway_reference' => $gatewayReference ?: $lockedDeposit->gateway_reference,
                'completed_at' => now(),
            ]);

            $depositMoney = Money::fromETB((float) $lockedDeposit->amount);
            $campaign = Campaign::lockForUpdate()->findOrFail($lockedDeposit->campaign_id);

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

            $advertiser = $campaign->advertiser()->first();
            $wasActivated = false;
            $queuedForReview = false;

            if ($campaign->status === CampaignStatus::DRAFT || $campaign->status === CampaignStatus::DEPLETED) {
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

            return true;
        });
    }
}
