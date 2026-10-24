<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Models\Question;

class GradeQuizAnswersAction
{
    public function execute(int $questionId, string $selectedOption): bool
    {
        // TODO: Grade 15s timed quiz answers
        return true;
    }
}
