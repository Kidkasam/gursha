<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;
use Illuminate\Support\Facades\DB;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\ValueObjects\Money;
use App\Shared\Enums\CampaignStatus;

class DeductCampaignBudgetAction implements CampaignBudgetInterface
{
    public function deductBudget(int $campaignId, Money $amount): bool
    {
        return $this->execute($campaignId, $amount);
    }

    public function execute(int $campaignId, Money $amount): bool
    {
        return DB::transaction(function()use($campaignId,$amount){
            $campaign = Campaign::lockforupdate()->find($campaignId);
            if (! $campaign) {
                return false;
            }
            if($campaign->remaining_budget >= $amount->amount){
                $campaign->remaining_budget -= $amount->amount;
                $campaign->save();
                if($campaign->remaining_budget <= 0){
                    $campaign->status = CampaignStatus::DEPLETED;
                    $campaign->save();
                }
                return true;
            }           
            return false;
        });
        
    }
}
