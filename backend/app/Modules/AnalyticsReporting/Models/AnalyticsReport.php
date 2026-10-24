<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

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
}
