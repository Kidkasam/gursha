<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\DTOs;

final readonly class UserDemographicDTO
{
    public function __construct(
        public ?string $birthDate = null,
        public ?int $age = null,
        public ?string $ageBracket = null,
        public ?string $gender = null,
        public ?string $city = null,
        public ?string $name = null,
        public ?string $companyName = null,
        public ?string $email = null
    ) {}
}
