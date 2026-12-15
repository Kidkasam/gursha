<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Models\Question;

class GradeQuizAnswersAction
{
    public function execute(int $questionId, string $selectedOption): bool
    {
        $question = Question::findOrFail($questionId);
        if (strtolower(trim($selectedOption)) === strtolower(trim($question->correct_option))) {
            return true;
        }

        return false;
    }
}
