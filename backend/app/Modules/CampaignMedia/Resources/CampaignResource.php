<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CampaignResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'advertiser_id'    => $this->advertiser_id,
            'title'            => $this->title,
            'video_url'        => $this->video_url,
            'budget'           => (float) $this->budget,
            'remaining_budget' => (float) $this->remaining_budget,
            'reward_per_view'  => (float) $this->reward_per_view,
            'status'           => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'started_at'       => $this->started_at?->toISOString(),
            'completed_at'     => $this->completed_at?->toISOString(),
            'created_at'       => $this->created_at?->toISOString(),
        ];
    }
}
