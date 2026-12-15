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
            'id' => $this->id,
            'advertiser_id' => $this->advertiser_id,
            'title' => $this->title,
            'video_url' => $this->video_url,
            'has_uploaded_media' => ! empty($this->media_path),
            'budget' => (float) $this->budget,
            'remaining_budget' => (float) $this->remaining_budget,
            'refunded_amount' => (float) ($this->refunded_amount ?? 0),
            'reward_per_view' => (float) $this->reward_per_view,
            'duration_seconds' => (int) ($this->duration_seconds ?? 30),
            'target_cities' => $this->target_cities ?? [],
            'target_genders' => $this->target_genders ?? [],
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'advertiser_name' => $this->whenLoaded('advertiser', fn () => $this->advertiser?->name),
            'views_count' => $this->whenCounted('adInteractions'),
            'started_at' => $this->started_at instanceof \DateTimeInterface ? $this->started_at->toIso8601String() : $this->started_at,
            'completed_at' => $this->completed_at instanceof \DateTimeInterface ? $this->completed_at->toIso8601String() : $this->completed_at,
            'closed_at' => $this->closed_at instanceof \DateTimeInterface ? $this->closed_at->toIso8601String() : $this->closed_at,
            'closure_reason' => $this->closure_reason,
            'created_at' => $this->created_at instanceof \DateTimeInterface ? $this->created_at->toIso8601String() : $this->created_at,
        ];
    }
}
