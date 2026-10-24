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
            'id' => $this->resource->id ?? null,
            'title' => $this->resource->title ?? null,
            'video_url' => $this->resource->video_url ?? null,
            'reward_amount' => $this->resource->reward_amount ?? null,
            'status' => $this->resource->status ?? null,
        ];
    }
}
