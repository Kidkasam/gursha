<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Models;

use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AnalyticsReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'campaign_id',
        'total_views',
        'completed_views',
        'quiz_passed_count',
        'brand_recall_rate',
        'attention_score',
        'blocked_attempts_count',
        'sentiment_summary',
        'demographics_summary',
        'financial_metrics',
    ];

    protected function casts(): array
    {
        return [
            'total_views' => 'integer',
            'completed_views' => 'integer',
            'quiz_passed_count' => 'integer',
            'brand_recall_rate' => 'float',
            'attention_score' => 'float',
            'blocked_attempts_count' => 'integer',
            'sentiment_summary' => 'array',
            'demographics_summary' => 'array',
            'financial_metrics' => 'array',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class, 'campaign_id');
    }

    public function scopeForCampaign(Builder $query, int $campaignId): Builder
    {
        return $query->where('campaign_id', $campaignId);
    }

    public function scopePlatformLevel(Builder $query): Builder
    {
        return $query->whereNull('campaign_id');
    }
}
