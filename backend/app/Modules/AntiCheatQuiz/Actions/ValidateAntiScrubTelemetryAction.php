<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\DTOs\TelemetryVerificationDTO;

class ValidateAntiScrubTelemetryAction
{
    public function execute(TelemetryVerificationDTO $dto): bool
    {
        // TODO: Verify no scrub, tab blur, or window minimize violations
        return true;
    }
}
