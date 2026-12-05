<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AntiCheatQuiz\Actions\GradeQuizAnswersAction;
use App\Modules\AntiCheatQuiz\Actions\VerifyAndRewardSessionAction;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\AntiCheatQuiz\Requests\SubmitQuizAnswersRequest;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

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
                'message' => 'This session has already been verified and rewarded.',
                'quiz_passed' => (bool) $session->quiz_passed,
                'rewarded' => true,
            ], 409);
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
            DB::transaction(function () use ($session): void {
                $lockedSession = AdInteraction::with('campaign')
                    ->where('id', $session->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                $lockedFlags = $lockedSession->telemetry_flags ?? [];

                // Release reserved budget back to campaign atomically when viewer fails the attention check
                if (! empty($lockedFlags['budget_reserved'])) {
                    $campaign = Campaign::where('id', $lockedSession->campaign_id)->lockForUpdate()->first();
                    if ($campaign) {
                        $refund = Money::fromETB((float) ($lockedFlags['reserved_reward_amount'] ?? $campaign->reward_per_view ?? 0));
                        $updatedRemaining = Money::fromETB((float) $campaign->remaining_budget)->add($refund);
                        $campaign->remaining_budget = $updatedRemaining->toDecimal();
                        if ($campaign->status === CampaignStatus::DEPLETED && $updatedRemaining->isPositive()) {
                            $campaign->status = CampaignStatus::ACTIVE;
                        }
                        $campaign->save();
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

        $session->quiz_passed = true;
        $session->save();

        $rewarded = $rewardAction->execute($session->id);

        if (! $rewarded) {
            return response()->json([
                'message' => 'Verification failed due to playback violations or insufficient budget.',
                'quiz_passed' => true,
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
