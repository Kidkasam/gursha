<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\DTOs;

final readonly class TelemetryVerificationDTO
{
    public function __construct(
        public int $sessionId,
        public float $duration,
        public float $watchedDuration,
        public int $blurCount,
        public int $seekCount
    ) {}
}
