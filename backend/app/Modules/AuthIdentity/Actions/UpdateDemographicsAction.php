<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\DTOs\UserDemographicDTO;
use App\Modules\AuthIdentity\Models\User;

class UpdateDemographicsAction
{
    public function execute(User $user, UserDemographicDTO $dto): bool
    {
        $payload = array_filter([
            'name' => $dto->name !== null && trim($dto->name) !== '' ? trim($dto->name) : null,
            'email' => $dto->email !== null && trim($dto->email) !== '' ? strtolower(trim($dto->email)) : null,
            'company_name' => $dto->companyName !== null ? trim($dto->companyName) : null,
            'birth_date' => $dto->birthDate,
            'gender' => $dto->gender,
            'city' => $dto->city,
        ], fn ($val) => $val !== null);

        if (! empty($payload)) {
            $user->update($payload);
        }

        return true;
    }
}
