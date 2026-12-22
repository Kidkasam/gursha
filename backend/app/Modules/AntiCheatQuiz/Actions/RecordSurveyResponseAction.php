<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Models\SurveyResponse;

class RecordSurveyResponseAction
{
    public function execute(
        int $userId,
        int $campaignId,
        string $question,
        string $selectedAnswer,
        bool $optedIn = false
    ): SurveyResponse {
        return SurveyResponse::create([
            'user_id' => $userId,
            'campaign_id' => $campaignId,
            'question' => $question,
            'selected_answer' => $selectedAnswer,
            'opted_in' => $optedIn,
        ]);
    }
}
