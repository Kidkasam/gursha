<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Models;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property array<string, mixed>|null $telemetry_flags
 * @property bool $completed
 * @property bool $quiz_passed
 * @property float $watched_seconds
 */
class AdInteraction extends Model
{
    use HasFactory;

    /** @var list<string> */
    public const TELEMETRY_VIOLATION_FLAGS = [
        'seek_violation',
        'excessive_blur',
        'speed_hack_detected',
        'insufficient_watch_telemetry',
    ];

    protected $fillable = [
        'user_id',
        'campaign_id',
        'watched_seconds',
        'completed',
        'quiz_passed',
        'telemetry_flags',
    ];

    public static function hasTelemetryViolation(?array $flags): bool
    {
        if (empty($flags)) {
            return false;
        }

        foreach (self::TELEMETRY_VIOLATION_FLAGS as $flag) {
            if (! empty($flags[$flag])) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeWithTelemetryViolation(Builder $query): Builder
    {
        return $query->where(function (Builder $sub): void {
            foreach (self::TELEMETRY_VIOLATION_FLAGS as $index => $flag) {
                $method = $index === 0 ? 'where' : 'orWhere';
                $sub->{$method}("telemetry_flags->{$flag}", true);
            }
        });
    }

    protected function casts(): array
    {
        return [
            'completed' => 'boolean',
            'quiz_passed' => 'boolean',
            'telemetry_flags' => 'array',
            'watched_seconds' => 'float',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class, 'campaign_id');
    }
}
