<?php

declare(strict_types=1);

namespace App\Shared\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class SessionPurger
{
    /**
     * Remove stored database sessions for a user after credential reset or suspension.
     */
    public static function purgeDatabaseSessions(int $userId, ?string $exceptSessionId = null): void
    {
        $table = (string) config('session.table', 'sessions');
        if (! Schema::hasTable($table)) {
            return;
        }

        $query = DB::table($table)->where('user_id', $userId);
        if ($exceptSessionId !== null && $exceptSessionId !== '') {
            $query->where('id', '!=', $exceptSessionId);
        }

        $query->delete();
    }
}
