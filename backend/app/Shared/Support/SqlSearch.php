<?php

declare(strict_types=1);

namespace App\Shared\Support;

final class SqlSearch
{
    /**
     * Build a lowercase wildcard LIKE pattern with escaped SQL metacharacters.
     */
    public static function likePattern(string $query): string
    {
        $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower(trim($query)));

        return "%{$escaped}%";
    }
}
