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
        $user = $request->user();

        // Enforce IDOR protection: Session must belong to authenticated user
        $session = AdInteraction::with('campaign')
            ->where('id', $request->validated('session_id'))
            ->where('user_id', $user->id)
            ->firstOrFail();

        // Reject if session is already completed to avoid duplicate submissions
        if ($session->completed) {
            return response()->json([
                'message'     => 'This session has already been verified and rewarded.',
                'quiz_passed' => (bool) $session->quiz_passed,
                'rewarded'    => true,
            ], 409);
        }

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
