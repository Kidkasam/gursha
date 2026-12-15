<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Models;

use App\Modules\AnalyticsReporting\Models\AnalyticsReport;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use App\Modules\AuthIdentity\Models\User;
use App\Shared\Enums\CampaignStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Campaign extends Model
{
    use HasFactory;

    protected $fillable = [
        'advertiser_id',
        'title',
        'video_url',
        'media_path',
        'budget',
        'remaining_budget',
        'refunded_amount',
        'reward_per_view',
        'target_cities',
        'target_genders',
        'min_age',
        'max_age',
        'duration_seconds',
        'status',
        'started_at',
        'completed_at',
        'closed_at',
        'closure_reason',
    ];

    protected function casts(): array
    {
        return [
            'status' => CampaignStatus::class,
            'budget' => 'float',
            'remaining_budget' => 'float',
            'refunded_amount' => 'float',
            'reward_per_view' => 'float',
            'target_cities' => 'array',
            'target_genders' => 'array',
            'min_age' => 'integer',
            'max_age' => 'integer',
            'duration_seconds' => 'integer',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function advertiser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'advertiser_id');
    }

    public function questions(): HasMany
    {
        return $this->hasMany(Question::class, 'campaign_id');
    }

    public function adInteractions(): HasMany
    {
        return $this->hasMany(AdInteraction::class, 'campaign_id');
    }

    public function surveyResponses(): HasMany
    {
        return $this->hasMany(SurveyResponse::class, 'campaign_id');
    }

    public function analyticsReport(): HasOne
    {
        return $this->hasOne(AnalyticsReport::class, 'campaign_id');
    }
}
