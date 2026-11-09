<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\DTOs\TelemetryVerificationDTO;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;

class ValidateAntiScrubTelemetryAction
{
    private const MAX_ALLOWED_BLURS = 2;

    public function execute(TelemetryVerificationDTO $dto, ?int $userId = null): bool
    {
        $query = AdInteraction::query()->where('id', $dto->sessionId);

        if ($userId !== null) {
            $query->where('user_id', $userId);
        }

        $session = $query->firstOrFail();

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

        $session->watched_seconds = max((float) $session->watched_seconds, (float) $dto->watchedDuration);
        $session->telemetry_flags = $flags;
        $session->save();

        return $isValid;
    }
}
