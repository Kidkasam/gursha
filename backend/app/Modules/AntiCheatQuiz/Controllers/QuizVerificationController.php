<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AntiCheatQuiz\Actions\GradeQuizAnswersAction;
use App\Modules\AntiCheatQuiz\Actions\VerifyAndRewardSessionAction;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Requests\SubmitQuizAnswersRequest;
use Illuminate\Http\JsonResponse;

class QuizVerificationController extends Controller
{
    public function verify(
        SubmitQuizAnswersRequest $request,
        GradeQuizAnswersAction $gradeAction,
        VerifyAndRewardSessionAction $rewardAction
    ): JsonResponse {
        $session = AdInteraction::with('campaign')->findOrFail($request->validated('session_id'));

       
        $isCorrect = $gradeAction->execute(
            (int) $request->validated('question_id'),
            (string) $request->validated('selected_option')
        );

        $session->quiz_passed = $isCorrect;
        $session->save();

        if (! $isCorrect) {
            return response()->json([
                'message'     => 'Incorrect answer. Attention check failed.',
                'quiz_passed' => false,
                'rewarded'    => false,
            ], 422);
        }

       
        $rewarded = $rewardAction->execute($session->id);

        if (! $rewarded) {
            return response()->json([
                'message'     => 'Verification failed due to playback violations or insufficient budget.',
                'quiz_passed' => true,
                'rewarded'    => false,
            ], 422);
        }

        return response()->json([
            'message'     => 'Ad verified and rewarded successfully!',
            'quiz_passed' => true,
            'rewarded'    => true,
            'data'        => [
                'session_id'    => $session->id,
                'reward_amount' => (float) $session->campaign?->reward_per_view,
            ],
        ], 200);
    }
}
