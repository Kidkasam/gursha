<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;

class DeductCampaignBudgetAction implements CampaignBudgetInterface
{
    public function deductBudget(int $campaignId, Money $amount): bool
    {
        return $this->execute($campaignId, $amount);
    }

    public function execute(int $campaignId, Money $amount): bool
    {
        if (! $amount->isPositive()) {
            return false;
        }

        return DB::transaction(function () use ($campaignId, $amount): bool {
            $campaign = Campaign::lockForUpdate()->find($campaignId);
            if (! $campaign) {
                return false;
            }

            $remaining = Money::fromETB((float) $campaign->remaining_budget);

            if ($remaining->isGreaterThanOrEqual($amount)) {
                $updatedRemaining = $remaining->subtract($amount);
                $campaign->remaining_budget = $updatedRemaining->toDecimal();

                if (! $updatedRemaining->isPositive()) {
                    $campaign->status = CampaignStatus::DEPLETED;
                }

                $campaign->save();

                return true;
            }

            return false;
        });
    }
}
