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
use Illuminate\Support\Carbon;

/**
 * @property CampaignStatus $status
 * @property float $budget
 * @property float $remaining_budget
 * @property float $refunded_amount
 * @property float $reward_per_view
 * @property array<int, string>|null $target_cities
 * @property array<int, string>|null $target_genders
 * @property int|null $min_age
 * @property int|null $max_age
 * @property int $duration_seconds
 * @property Carbon|null $started_at
 * @property Carbon|null $completed_at
 * @property Carbon|null $closed_at
 * @property Carbon|null $reviewed_at
 * @property Carbon|null $created_at
 */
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
        'reviewed_by',
        'reviewed_at',
        'review_note',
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
            'reviewed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function advertiser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'advertiser_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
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

    /**
     * @return HasMany<CampaignDeposit, $this>
     */
    public function deposits(): HasMany
    {
        return $this->hasMany(CampaignDeposit::class, 'campaign_id');
    }

    /**
     * @return HasMany<CampaignEscrowLedger, $this>
     */
    public function escrowLedgers(): HasMany
    {
        return $this->hasMany(CampaignEscrowLedger::class, 'campaign_id');
    }

    /**
     * @return HasOne<CampaignDeposit, $this>
     */
    public function latestPendingDeposit(): HasOne
    {
        return $this->hasOne(CampaignDeposit::class, 'campaign_id')
            ->where('status', 'pending')
            ->latestOfMany();
    }
}
