<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AdInteraction extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'campaign_id',
        'watched_seconds',
        'completed',
        'quiz_passed',
        'telemetry_flags',
    ];

    protected function casts(): array
    {
        return [
            'completed' => 'boolean',
            'quiz_passed' => 'boolean',
            'telemetry_flags' => 'array',
        ];
    }
}
