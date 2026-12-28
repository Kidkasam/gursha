<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AntiCheatQuiz\Actions\GradeQuizAnswersAction;
use App\Modules\AntiCheatQuiz\Actions\VerifyAndRewardSessionAction;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\AntiCheatQuiz\Requests\SubmitQuizAnswersRequest;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class QuizVerificationController extends Controller
{
    public function verify(
        SubmitQuizAnswersRequest $request,
        GradeQuizAnswersAction $gradeAction,
        VerifyAndRewardSessionAction $rewardAction,
        CampaignBudgetInterface $campaignBudget
    ): JsonResponse {
        $user = $request->user();

        // Enforce IDOR protection: Session must belong to authenticated user
        $session = AdInteraction::with('campaign')
            ->where('id', $request->validated('session_id'))
            ->where('user_id', $user->id)
            ->firstOrFail();

        // Reject if session is already completed to avoid duplicate submissions
        if ($session->completed) {
            if ($session->quiz_passed) {
                return response()->json([
                    'message' => 'This session has already been verified and rewarded.',
                    'quiz_passed' => true,
                    'rewarded' => true,
                ], 409);
            }

            return response()->json([
                'message' => 'This verification session is closed and ineligible for reward retry.',
                'quiz_passed' => false,
                'rewarded' => false,
            ], 422);
        }

        $questionId = (int) $request->validated('question_id');
        $flags = $session->telemetry_flags ?? [];

        // 1. Verify question belongs to the campaign being watched
        $questionBelongsToCampaign = Question::where('id', $questionId)
            ->where('campaign_id', $session->campaign_id)
            ->exists();

        // 2. If an assigned question was bound to the session at start, strictly enforce matching ID
        $matchesAssigned = empty($flags['assigned_question_id']) || (int) $flags['assigned_question_id'] === $questionId;

        if (! $questionBelongsToCampaign || ! $matchesAssigned) {
            return response()->json([
                'message' => 'Invalid question submitted for this verification session.',
                'quiz_passed' => false,
                'rewarded' => false,
            ], 422);
        }

        $isCorrect = $gradeAction->execute(
            $questionId,
            (string) $request->validated('selected_option')
        );

        if (! $isCorrect) {
            DB::transaction(function () use ($session, $campaignBudget): void {
                $lockedSession = AdInteraction::with('campaign')
                    ->where('id', $session->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                $lockedFlags = $lockedSession->telemetry_flags ?? [];

                // Release reserved budget back to CampaignMedia atomically when viewer fails the check
                if (! empty($lockedFlags['budget_reserved'])) {
                    $refundAmount = (float) ($lockedFlags['reserved_reward_amount'] ?? $lockedSession->campaign?->reward_per_view ?? 0);
                    if ($refundAmount > 0) {
                        $campaignBudget->releaseReservation(
                            (int) $lockedSession->campaign_id,
                            Money::fromETB($refundAmount)
                        );
                        $releasedCampaignId = (int) $lockedSession->campaign_id;
                        DB::afterCommit(static function () use ($campaignBudget, $releasedCampaignId): void {
                            $campaignBudget->notifyIfExhausted($releasedCampaignId);
                        });
                    }
                    $lockedFlags['budget_reserved'] = false;
                }

                $lockedSession->quiz_passed = false;
                $lockedSession->completed = true;
                $lockedSession->telemetry_flags = $lockedFlags;
                $lockedSession->save();
            });

            return response()->json([
                'message' => 'Incorrect answer. Attention check failed.',
                'quiz_passed' => false,
                'rewarded' => false,
            ], 422);
        }

        $rewarded = $rewardAction->execute($session->id, true);

        if (! $rewarded) {
            return response()->json([
                'message' => 'Verification failed due to playback violations or insufficient budget.',
                'quiz_passed' => false,
                'rewarded' => false,
            ], 422);
        }

        return response()->json([
            'message' => 'Ad verified and rewarded successfully!',
            'quiz_passed' => true,
            'rewarded' => true,
            'data' => [
                'session_id' => $session->id,
                'reward_amount' => (float) $session->campaign?->reward_per_view,
            ],
        ], 200);
    }
}
