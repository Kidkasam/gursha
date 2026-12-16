<?php

declare(strict_types=1);

namespace App\Shared\Support;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;

final class ApiPagination
{
    /**
     * Resolve a bounded per-page query parameter for API list endpoints.
     */
    public static function resolvePerPage(Request $request, int $default = 50, int $max = 100): int
    {
        return min($max, max(1, (int) $request->query('per_page', $default)));
    }

    /**
     * Build standard pagination metadata for resource responses.
     *
     * @return array{current_page: int, per_page: int, total: int, last_page: int}
     */
    public static function meta(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'last_page' => $paginator->lastPage(),
        ];
    }
}
