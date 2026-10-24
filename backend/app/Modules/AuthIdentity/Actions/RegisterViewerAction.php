<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\DTOs\UserDemographicDTO;
use App\Modules\AuthIdentity\Events\UserRegisteredEvent;
use App\Modules\AuthIdentity\Models\User;

class RegisterViewerAction
{
    public function execute(array $data, ?UserDemographicDTO $demographics = null): User
    {
        // TODO: Register viewer and fire UserRegisteredEvent
        return new User();
    }
}
