<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Support;

/**
 * Normalizes Ethiopian mobile phone numbers between local (09.../07...) and E.164 (+251...) forms.
 */
final class PhoneNumberNormalizer
{
    public static function toLocal(?string $phone): string
    {
        $clean = preg_replace('/[\s\-\(\)]+/', '', trim((string) $phone));

        if (str_starts_with($clean, '+251')) {
            return '0' . substr($clean, 4);
        }

        if (str_starts_with($clean, '251')) {
            return '0' . substr($clean, 3);
        }

        if (preg_match('/^[79]\d{8}$/', $clean) === 1) {
            return '0' . $clean;
        }

        return $clean;
    }

    public static function toInternational(?string $phone): string
    {
        $local = self::toLocal($phone);

        if (str_starts_with($local, '0')) {
            return '+251' . substr($local, 1);
        }

        return str_starts_with($local, '+') ? $local : '+251' . $local;
    }

    public static function isValidEthiopianLocal(string $localPhone): bool
    {
        return preg_match('/^0[79]\d{8}$/', $localPhone) === 1;
    }
}
