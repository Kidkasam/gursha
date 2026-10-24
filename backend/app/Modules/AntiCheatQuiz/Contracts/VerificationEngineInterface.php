<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Contracts;

interface VerificationEngineInterface
{
    public function isSessionValid(int $sessionId): bool;
}
