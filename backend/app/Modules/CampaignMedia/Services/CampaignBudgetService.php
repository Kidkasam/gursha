<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Services;

use App\Modules\AuthIdentity\Contracts\UserTargetingInterface;
use App\Modules\CampaignMedia\Actions\DeductCampaignBudgetAction;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Support\CampaignEligibility;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Support\LifecycleNotifier;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class CampaignBudgetService implements CampaignBudgetInterface
{
    public function __construct(
        protected DeductCampaignBudgetAction $deductAction,
        protected ?UserTargetingInterface $userTargeting = null
    ) {}

    public function deductBudget(int $campaignId, Money $amount): bool
    {
        return $this->deductAction->execute($campaignId, $amount);
    }

    public function reserveReward(int $campaignId, ?int $userId = null): Money
    {
        return DB::transaction(function () use ($campaignId, $userId): Money {
            $campaign = Campaign::query()
                ->where('id', $campaignId)
                ->where('status', CampaignStatus::ACTIVE)
                ->lockForUpdate()
                ->firstOrFail();

            if (! CampaignEligibility::isWithinScheduleWindow($campaign)) {
                abort(422, 'Campaign is outside its active schedule window.');
            }

            if ($userId !== null && $this->userTargeting !== null) {
                $demographics = $this->userTargeting->getViewerDemographics($userId);
                if (! CampaignEligibility::matchesViewerTargeting($campaign, $demographics)) {
                    abort(403, 'You are not eligible for this targeted campaign.');
                }
            }

            $rewardMoney = Money::fromETB((float) $campaign->reward_per_view);
            $remainingMoney = Money::fromETB((float) $campaign->remaining_budget);

            if ($remainingMoney->isLessThan($rewardMoney)) {
                abort(422, 'Campaign budget is depleted.');
            }

            $updatedRemaining = $remainingMoney->subtract($rewardMoney);
            $campaign->remaining_budget = $updatedRemaining->toDecimal();

            if (! $updatedRemaining->isPositive()) {
                $campaign->status = CampaignStatus::DEPLETED;
            }

            $campaign->save();

            return $rewardMoney;
        });
    }

    public function notifyIfExhausted(int $campaignId): void
    {
        $campaign = Campaign::query()
            ->with('advertiser')
            ->find($campaignId);

        if (! $campaign) {
            return;
        }

        $rewardMoney = Money::fromETB((float) $campaign->reward_per_view);
        $remainingMoney = Money::fromETB((float) $campaign->remaining_budget);

        if (! $remainingMoney->isLessThan($rewardMoney)) {
            return;
        }

        // Wait until all active reserved sessions complete or release before declaring depletion.
        $hasActiveReservation = $campaign->adInteractions()
            ->where('completed', false)
            ->where('telemetry_flags->budget_reserved', true)
            ->exists();

        if ($hasActiveReservation) {
            return;
        }

        $notifyGuardKey = "campaign_depleted_notified:{$campaign->id}:" . (string) $campaign->budget;
        if (! Cache::add($notifyGuardKey, 1, now()->addDays(7))) {
            return;
        }

        LifecycleNotifier::notifyIfEmailVerified(
            $campaign->advertiser,
            PlatformEventNotification::campaignDepleted(
                (string) $campaign->title,
                number_format((float) $campaign->budget, 2)
            )
        );
    }

    public function releaseReservation(int $campaignId, Money $amount): void
    {
        if (! $amount->isPositive()) {
            return;
        }

        DB::transaction(function () use ($campaignId, $amount): void {
            $campaign = Campaign::query()
                ->where('id', $campaignId)
                ->lockForUpdate()
                ->first();

            if (! $campaign || $campaign->status === CampaignStatus::COMPLETED || $campaign->closed_at !== null) {
                return;
            }

            $updatedRemaining = Money::fromETB((float) $campaign->remaining_budget)->add($amount);
            $campaign->remaining_budget = $updatedRemaining->toDecimal();

            if ($campaign->status === CampaignStatus::DEPLETED && $updatedRemaining->isPositive()) {
                $campaign->status = CampaignStatus::ACTIVE;
            }

            $campaign->save();
        });
    }
}
