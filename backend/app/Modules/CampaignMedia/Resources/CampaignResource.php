<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Resources;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Campaign
 */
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
            'advertiser_company_name' => $this->whenLoaded('advertiser', fn () => $this->advertiser?->company_name),
            'advertiser_verified' => $this->whenLoaded('advertiser', fn () => (bool) $this->advertiser?->isAdvertiserVerified()),
            'advertiser_kyb_status' => $this->whenLoaded('advertiser', fn () => $this->advertiser?->kyb_status ?? 'unverified'),
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'review_note' => $this->review_note,
            'views_count' => $this->whenCounted('adInteractions'),
            'pending_deposit' => $this->whenLoaded('latestPendingDeposit', function () {
                $pending = $this->latestPendingDeposit;

                if (! $pending instanceof CampaignDeposit) {
                    return null;
                }

                return [
                    'id' => $pending->id,
                    'reference' => $pending->reference,
                    'gateway' => $pending->gateway,
                    'status' => $pending->status,
                    'amount' => (float) $pending->amount,
                    'checkout_url' => $pending->checkout_url,
                ];
            }),
            'started_at' => $this->started_at?->toIso8601String(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'closed_at' => $this->closed_at?->toIso8601String(),
            'closure_reason' => $this->closure_reason,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
