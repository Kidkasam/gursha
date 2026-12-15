<?php

declare(strict_types=1);

namespace App\Shared\Services;

use App\Shared\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogger
{
    /**
     * Record an immutable administrative or financial audit log entry.
     *
     * @param  string  $action  Action key (e.g., 'PAYOUT_APPROVED', 'PAYOUT_REJECTED')
     * @param  string|null  $targetType  Model class or target descriptor
     * @param  string|int|null  $targetId  Identifier of the affected record
     * @param  array  $payload  Additional context, changes, before/after states
     * @param  int|null  $userId  Actor user ID (defaults to current request user)
     * @param  Request|null  $request  Current HTTP request for IP/UA capture
     */
    public static function record(
        string $action,
        ?string $targetType = null,
        string|int|null $targetId = null,
        array $payload = [],
        ?int $userId = null,
        ?Request $request = null
    ): AuditLog {
        $req = $request ?? request();
        $actorId = $userId ?? $req?->user()?->id;

        return AuditLog::create([
            'user_id' => $actorId,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId !== null ? (string) $targetId : null,
            'payload' => $payload,
            'ip_address' => $req?->ip(),
            'user_agent' => $req?->userAgent(),
            'created_at' => now(),
        ]);
    }
}
