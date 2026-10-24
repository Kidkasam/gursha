<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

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
}
