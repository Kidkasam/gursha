<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Contracts;

use App\Modules\AuthIdentity\DTOs\UserDemographicDTO;

interface UserTargetingInterface
{
    public function getViewerDemographics(int $userId): ?UserDemographicDTO;
}
