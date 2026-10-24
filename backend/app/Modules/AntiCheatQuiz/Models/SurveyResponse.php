<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SurveyResponse extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'campaign_id',
        'question',
        'selected_answer',
    ];
}
