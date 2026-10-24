<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\DTOs\UserDemographicDTO;
use App\Modules\AuthIdentity\Models\User;

class UpdateDemographicsAction
{
    public function execute(User $user, UserDemographicDTO $dto): bool
    {
        // TODO: Update demographics
        return true;
    }
}
