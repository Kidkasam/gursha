<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Services;

use App\Modules\CampaignMedia\Actions\DeductCampaignBudgetAction;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Support\LifecycleNotifier;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;

class CampaignBudgetService implements CampaignBudgetInterface
{
    public function __construct(
        protected DeductCampaignBudgetAction $deductAction
    ) {}

    public function deductBudget(int $campaignId, Money $amount): bool
    {
        return $this->deductAction->execute($campaignId, $amount);
    }

    public function reserveReward(int $campaignId): Money
    {
        return DB::transaction(function () use ($campaignId): Money {
            $campaign = Campaign::query()
                ->where('id', $campaignId)
                ->where('status', CampaignStatus::ACTIVE)
                ->lockForUpdate()
                ->firstOrFail();

            $rewardMoney = Money::fromETB((float) $campaign->reward_per_view);
            $remainingMoney = Money::fromETB((float) $campaign->remaining_budget);

            if ($remainingMoney->isLessThan($rewardMoney)) {
                abort(422, 'Campaign budget is depleted.');
            }

            $updatedRemaining = $remainingMoney->subtract($rewardMoney);
            $campaign->remaining_budget = $updatedRemaining->toDecimal();

            $becameDepleted = false;
            if (! $updatedRemaining->isPositive()) {
                $campaign->status = CampaignStatus::DEPLETED;
                $becameDepleted = true;
            }

            $campaign->save();

            if ($becameDepleted) {
                $campaignTitle = (string) $campaign->title;
                $totalBudgetEtb = number_format((float) $campaign->budget, 2);
                $advertiser = $campaign->advertiser;

                DB::afterCommit(static function () use ($advertiser, $campaignTitle, $totalBudgetEtb): void {
                    LifecycleNotifier::notifyIfEmailVerified(
                        $advertiser,
                        PlatformEventNotification::campaignDepleted($campaignTitle, $totalBudgetEtb)
                    );
                });
            }

            return $rewardMoney;
        });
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

            if (! $campaign) {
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
