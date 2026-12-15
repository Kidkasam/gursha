<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Commands;

use App\Modules\CampaignMedia\Actions\CloseCampaignAction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use Illuminate\Console\Command;

class ExpireEndedCampaignsCommand extends Command
{
    protected $signature = 'campaigns:expire-ended';

    protected $description = 'Close ended campaigns past completed_at and reconcile unspent escrow balances.';

    public function handle(CloseCampaignAction $closeCampaignAction): int
    {
        $ended = Campaign::query()
            ->whereIn('status', [
                CampaignStatus::ACTIVE->value,
                CampaignStatus::PAUSED->value,
                CampaignStatus::DEPLETED->value,
            ])
            ->whereNull('closed_at')
            ->whereNotNull('completed_at')
            ->where('completed_at', '<=', now())
            ->orderBy('id')
            ->limit(200)
            ->get();

        $closedCount = 0;

        foreach ($ended as $campaign) {
            $result = $closeCampaignAction->execute($campaign, 'Campaign schedule expired at completed_at.');
            if (! $result['already_closed']) {
                $closedCount++;
            }
        }

        $this->info("Closed {$closedCount} expired campaign(s).");

        return self::SUCCESS;
    }
}
