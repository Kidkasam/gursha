<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Enums\CampaignStatus;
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

            $campaign = Campaign::lockForUpdate()->findOrFail($lockedDeposit->campaign_id);
            $campaign->budget += $lockedDeposit->amount;
            $campaign->remaining_budget += $lockedDeposit->amount;

            if ($campaign->status === CampaignStatus::DRAFT || $campaign->status === CampaignStatus::DEPLETED) {
                $campaign->status = CampaignStatus::ACTIVE;
            }

            $campaign->save();

            return true;
        });
    }
}
