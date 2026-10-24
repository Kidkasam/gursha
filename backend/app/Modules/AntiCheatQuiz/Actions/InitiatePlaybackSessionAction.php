<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;

class InitiatePlaybackSessionAction
{
    public function execute(int $userId, int $campaignId): AdInteraction
    {
        // TODO: Start playback session tracking
        return new AdInteraction();
    }
}
