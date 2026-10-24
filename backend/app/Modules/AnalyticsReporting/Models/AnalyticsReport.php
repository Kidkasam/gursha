<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Models;

use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AnalyticsReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'campaign_id',
        'brand_recall_rate',
        'sentiment_summary',
        'demographics_summary',
    ];

    protected function casts(): array
    {
        return [
            'sentiment_summary' => 'array',
            'demographics_summary' => 'array',
            'brand_recall_rate' => 'float',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class, 'campaign_id');
    }
}
