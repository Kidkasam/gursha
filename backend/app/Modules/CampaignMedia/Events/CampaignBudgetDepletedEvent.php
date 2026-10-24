<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Events;

use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CampaignBudgetDepletedEvent
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public Campaign $campaign
    ) {}
}
