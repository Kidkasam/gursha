<?php

declare(strict_types=1);

namespace App\Shared\ValueObjects;

use InvalidArgumentException;

final readonly class Money
{
    public float $amount;

    public int $santim;

    public string $currency;

    public function __construct(
        float|int $amount,
        string $currency = 'ETB',
        ?int $santim = null
    ) {
        $resolvedSantim = $santim ?? (int) round((float) $amount * 100);

        if ($resolvedSantim < 0) {
            throw new InvalidArgumentException('Money amount cannot be negative.');
        }

        $normalizedCurrency = strtoupper(trim($currency));
        if ($normalizedCurrency === '') {
            throw new InvalidArgumentException('Currency cannot be empty.');
        }

        $this->santim = $resolvedSantim;
        $this->amount = round($resolvedSantim / 100, 2);
        $this->currency = $normalizedCurrency;
    }

    public static function fromETB(float|int|string $amount): self
    {
        return new self((float) $amount, 'ETB');
    }

    public static function fromSantim(int $santim, string $currency = 'ETB'): self
    {
        return new self(round($santim / 100, 2), $currency, $santim);
    }

    public static function zero(string $currency = 'ETB'): self
    {
        return new self(0, $currency, 0);
    }

    public function add(self $other): self
    {
        $this->assertSameCurrency($other);

        return self::fromSantim($this->santim + $other->santim, $this->currency);
    }

    public function subtract(self $other): self
    {
        $this->assertSameCurrency($other);

        if ($other->santim > $this->santim) {
            throw new InvalidArgumentException('Resulting money amount cannot be negative.');
        }

        return self::fromSantim($this->santim - $other->santim, $this->currency);
    }

    public function equals(self $other): bool
    {
        return $this->currency === $other->currency && $this->santim === $other->santim;
    }

    public function isLessThan(self $other): bool
    {
        $this->assertSameCurrency($other);

        return $this->santim < $other->santim;
    }

    public function isGreaterThanOrEqual(self $other): bool
    {
        $this->assertSameCurrency($other);

        return $this->santim >= $other->santim;
    }

    public function isPositive(): bool
    {
        return $this->santim > 0;
    }

    public function toDecimal(): float
    {
        return round($this->santim / 100, 2);
    }

    public function format(): string
    {
        return number_format($this->santim / 100, 2, '.', '');
    }

    private function assertSameCurrency(self $other): void
    {
        if ($this->currency !== $other->currency) {
            throw new InvalidArgumentException(
                "Currency mismatch: cannot combine {$this->currency} with {$other->currency}."
            );
        }
    }
}
