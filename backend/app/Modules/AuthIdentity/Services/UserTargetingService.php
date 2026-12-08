<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Services;

use App\Modules\AuthIdentity\Contracts\UserTargetingInterface;
use App\Modules\AuthIdentity\DTOs\UserDemographicDTO;
use App\Modules\AuthIdentity\Models\User;

class UserTargetingService implements UserTargetingInterface
{
    public function getViewerDemographics(int $userId): ?UserDemographicDTO
    {
        $user = User::find($userId);

        if (! $user) {
            return null;
        }

        return new UserDemographicDTO(
            birthDate:  $user->birth_date?->format('Y-m-d'),
            age:        $user->age,
            ageBracket: $user->age_bracket,
            gender:     $user->gender,
            city:       $user->city,
        );
    }
}
