<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AntiCheatQuiz\Actions\InitiatePlaybackSessionAction;
use App\Modules\AntiCheatQuiz\Actions\ValidateAntiScrubTelemetryAction;
use App\Modules\AntiCheatQuiz\DTOs\TelemetryVerificationDTO;
use App\Modules\AntiCheatQuiz\Requests\PlaybackTelemetryRequest;
use App\Modules\AntiCheatQuiz\Resources\PlaybackSessionResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlaybackSessionController extends Controller
{
    public function start(Request $request, InitiatePlaybackSessionAction $action): JsonResponse
    {
        $validated = $request->validate([
            'campaign_id' => ['required', 'integer', 'exists:campaigns,id'],
        ]);

        $session = $action->execute(
            (int) $request->user()->id,
            (int) $validated['campaign_id']
        );

        return response()->json([
            'message' => trans('Session started successfully.'),
            'data'    => new PlaybackSessionResource($session),
        ], 201);
    }


    public function telemetry(Request $request, ValidateAntiScrubTelemetryAction $action): JsonResponse
    {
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

        $isValid = $action->execute($dto);

        return response()->json([
            'message' => $isValid ? 'Telemetry validated successfully.' : 'Telemetry validation failed.',
            'data'    => $isValid,
        ]);
    }
}
