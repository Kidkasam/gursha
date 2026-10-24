<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AntiCheatQuiz\Actions\GradeQuizAnswersAction;
use App\Modules\AntiCheatQuiz\Actions\VerifyAndRewardSessionAction;
use App\Modules\AntiCheatQuiz\Requests\SubmitQuizAnswersRequest;
use Illuminate\Http\JsonResponse;

class QuizVerificationController extends Controller
{
    public function verify(
        SubmitQuizAnswersRequest $request,
        GradeQuizAnswersAction $gradeAction,
        VerifyAndRewardSessionAction $rewardAction
    ): JsonResponse {
        // TODO: Verify quiz & reward
        return response()->json([]);
    }
}
