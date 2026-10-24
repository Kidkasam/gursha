<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Models\SurveyResponse;

class RecordSurveyResponseAction
{
    public function execute(int $userId, int $campaignId, string $response): SurveyResponse
    {
        // TODO: Record 1-question market research response
        return new SurveyResponse();
    }
}
