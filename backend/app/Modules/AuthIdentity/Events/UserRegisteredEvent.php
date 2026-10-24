<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Events;

use App\Modules\AuthIdentity\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class UserRegisteredEvent
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public User $user
    ) {}
}
