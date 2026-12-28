<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AntiCheatQuiz\Actions\InitiatePlaybackSessionAction;
use App\Modules\AntiCheatQuiz\Actions\RecordSurveyResponseAction;
use App\Modules\AntiCheatQuiz\Actions\ValidateAntiScrubTelemetryAction;
use App\Modules\AntiCheatQuiz\DTOs\TelemetryVerificationDTO;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Resources\PlaybackSessionResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlaybackSessionController extends Controller
{
    public function start(Request $request, InitiatePlaybackSessionAction $action): JsonResponse
    {
        $user = $request->user();

        if (! $user->isViewer()) {
            return response()->json([
                'message' => 'Only viewers can start rewarded playback sessions.',
            ], 403);
        }

        if (! $user->isPhoneVerified()) {
            return response()->json([
                'message' => 'Please verify your phone number before watching rewarded ads.',
            ], 403);
        }

        $validated = $request->validate([
            'campaign_id' => ['required', 'integer', 'exists:campaigns,id'],
        ]);

        $session = $action->execute(
            (int) $user->id,
            (int) $validated['campaign_id']
        );

        return response()->json([
            'message' => trans('Session started successfully.'),
            'data' => new PlaybackSessionResource($session),
        ], 201);
    }

    public function telemetry(Request $request, ValidateAntiScrubTelemetryAction $action): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'session_id' => ['required', 'integer', 'exists:ad_interactions,id'],
            'duration' => ['required', 'numeric', 'min:0'],
            'watched_duration' => ['required', 'numeric', 'min:0'],
            'blur_count' => ['required', 'integer', 'min:0'],
            'seek_count' => ['required', 'integer', 'min:0'],
        ]);

        $dto = new TelemetryVerificationDTO(
            (int) $validated['session_id'],
            (float) $validated['duration'],
            (float) $validated['watched_duration'],
            (int) $validated['blur_count'],
            (int) $validated['seek_count']
        );

        $isValid = $action->execute($dto, (int) $user->id);

        return response()->json([
            'message' => $isValid ? 'Telemetry validated successfully.' : 'Telemetry validation failed.',
            'data' => $isValid,
        ]);
    }

    public function survey(Request $request, RecordSurveyResponseAction $action): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'session_id' => ['required', 'integer', 'exists:ad_interactions,id'],
            'campaign_id' => ['required', 'integer', 'exists:campaigns,id'],
            'question' => ['required', 'string', 'max:500'],
            'selected_answer' => ['required', 'string', 'max:255'],
            'opted_in' => ['sometimes', 'boolean'],
        ]);

        return DB::transaction(function () use ($user, $validated, $action): JsonResponse {
            $session = AdInteraction::query()
                ->where('id', $validated['session_id'])
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ((int) $session->campaign_id !== (int) $validated['campaign_id']) {
                return response()->json([
                    'message' => 'Survey campaign does not match playback session.',
                ], 422);
            }

            if (! $session->completed || ! $session->quiz_passed) {
                return response()->json([
                    'message' => 'Survey response requires a verified and completed viewing session.',
                ], 422);
            }

            $flags = $session->telemetry_flags ?? [];
            if (! empty($flags['survey_submitted'])) {
                return response()->json([
                    'message' => 'Survey response already submitted for this session.',
                ], 409);
            }

            $record = $action->execute(
                (int) $user->id,
                (int) $validated['campaign_id'],
                (string) $validated['question'],
                (string) $validated['selected_answer'],
                (bool) ($validated['opted_in'] ?? false)
            );

            $flags['survey_submitted'] = true;
            $session->telemetry_flags = $flags;
            $session->save();

            return response()->json([
                'message' => 'Survey response recorded successfully.',
                'data' => $record,
            ], 201);
        });
    }
}
