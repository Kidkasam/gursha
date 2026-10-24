<?php

declare(strict_types=1);

namespace App\Shared\ValueObjects;

final readonly class Money
{
    public function __construct(
        public float $amount,
        public string $currency = 'ETB'
    ) {}

    public static function fromETB(float $amount): self
    {
        return new self($amount, 'ETB');
    }
}
