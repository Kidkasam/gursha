<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AntiCheatQuiz\Actions\InitiatePlaybackSessionAction;
use App\Modules\AntiCheatQuiz\Actions\ValidateAntiScrubTelemetryAction;
use App\Modules\AntiCheatQuiz\Requests\PlaybackTelemetryRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlaybackSessionController extends Controller
{
    public function start(Request $request, InitiatePlaybackSessionAction $action): JsonResponse
    {
        // TODO: Start session
        return response()->json([]);
    }

    public function telemetry(PlaybackTelemetryRequest $request, ValidateAntiScrubTelemetryAction $action): JsonResponse
    {
        // TODO: Validate telemetry
        return response()->json([]);
    }
}
