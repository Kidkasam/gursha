<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Models;

use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Question extends Model
{
    use HasFactory;

    protected $fillable = [
        'campaign_id',
        'question_text',
        'options',
        'correct_option',
    ];

    protected function casts(): array
    {
        return [
            'options' => 'array',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class, 'campaign_id');
    }
}
