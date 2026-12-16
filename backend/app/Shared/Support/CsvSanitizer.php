<?php

declare(strict_types=1);

namespace App\Shared\Support;

final class CsvSanitizer
{
    public static function escapeCell(mixed $value): string
    {
        $text = str_replace(["\r", "\n"], ' ', (string) $value);
        $trimmed = ltrim($text);

        if ($trimmed !== '' && in_array($trimmed[0], ['=', '+', '-', '@', "\t"], true)) {
            return "'" . $text;
        }

        return $text;
    }

    /**
     * @param  list<string>  $headers
     * @param  iterable<int, list<mixed>>  $rows
     */
    public static function encode(array $headers, iterable $rows, bool $includeBom = true): string
    {
        $handle = fopen('php://temp', 'r+');
        if ($handle === false) {
            return '';
        }

        try {
            if ($includeBom) {
                fwrite($handle, "\xEF\xBB\xBF");
            }

            fputcsv($handle, array_map([self::class, 'escapeCell'], $headers));

            foreach ($rows as $row) {
                fputcsv($handle, array_map([self::class, 'escapeCell'], $row));
            }

            rewind($handle);

            return (string) stream_get_contents($handle);
        } finally {
            fclose($handle);
        }
    }
}
