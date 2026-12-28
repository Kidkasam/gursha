<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\DTOs\TelemetryVerificationDTO;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ValidateAntiScrubTelemetryAction
{
    private const MAX_ALLOWED_BLURS = 2;

    public function execute(TelemetryVerificationDTO $dto, ?int $userId = null): bool
    {
        return DB::transaction(function () use ($dto, $userId): bool {
            $query = AdInteraction::query()->where('id', $dto->sessionId);

            if ($userId !== null) {
                $query->where('user_id', $userId);
            }

            $session = $query->lockForUpdate()->firstOrFail();

            if ($session->completed) {
                throw new HttpException(409, 'Telemetry cannot be updated after playback session completion.');
            }

            $flags = $session->telemetry_flags ?? [];
            $isValid = true;

            if ($dto->seekCount > 0) {
                $flags['seek_violation'] = true;
                $isValid = false;
            }

            if ($dto->blurCount > self::MAX_ALLOWED_BLURS) {
                $flags['excessive_blur'] = true;
                $isValid = false;
            }

            // Clamp reported watched duration to actual server elapsed wall time + 2s clock skew buffer
            $elapsedSeconds = max(0.0, (float) $session->created_at->diffInMilliseconds(now(), false) / 1000.0);
            if ($dto->watchedDuration > ($elapsedSeconds + 5.0)) {
                $flags['speed_hack_detected'] = true;
                $isValid = false;
            }

            $trustedWatched = min((float) $dto->watchedDuration, $elapsedSeconds + 2.0);
            $session->watched_seconds = max((float) $session->watched_seconds, $trustedWatched);
            $flags['last_telemetry_at'] = now()->toIso8601String();
            $session->telemetry_flags = $flags;
            $session->save();

            return $isValid;
        });
    }
}
