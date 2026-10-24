<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Shared\Enums\CampaignStatus;

class Campaign extends Model
{
    use HasFactory;

    protected $fillable = [
        'advertiser_id',
        'title',
        'video_url',
        'budget',
        'remaining_budget',
        'reward_per_view',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'status' => CampaignStatus::class,
            'budget' => 'float',
            'remaining_budget' => 'float',
            'reward_per_view' => 'float',
        ];
    }
}
