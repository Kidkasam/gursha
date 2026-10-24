<?php

declare(strict_types=1);

namespace App\Shared\ValueObjects;

final readonly class PhoneNumber
{
    public function __construct(
        public string $value,
        public string $countryCode = '+251'
    ) {}
}
