<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Events;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class AdVerifiedSuccessfully
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public AdInteraction $interaction
    ) {}
}
