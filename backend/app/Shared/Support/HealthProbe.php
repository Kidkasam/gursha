<?php

declare(strict_types=1);

namespace App\Shared\Support;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

final class HealthProbe
{
    /**
     * Execute infrastructure health probe without exposing internal error details.
     */
    public static function response(): JsonResponse
    {
        $dbOk = false;
        $dbMessage = 'connected';
        try {
            DB::connection()->getPdo();
            $dbOk = true;
        } catch (Throwable $e) {
            Log::error('Health probe database error', ['error' => $e->getMessage()]);
            $dbMessage = 'unreachable';
        }

        $cacheOk = false;
        $cacheMessage = 'operational';
        try {
            Cache::put('health_probe', true, 10);
            $cacheOk = (bool) Cache::get('health_probe');
            if (! $cacheOk) {
                $cacheMessage = 'cache write/read failed';
            }
        } catch (Throwable $e) {
            Log::error('Health probe cache error', ['error' => $e->getMessage()]);
            $cacheMessage = 'unreachable';
        }

        $healthy = $dbOk && $cacheOk;

        return response()->json([
            'status' => $healthy ? 'healthy' : 'degraded',
            'services' => [
                'database' => $dbMessage,
                'cache' => $cacheMessage,
            ],
            'timestamp' => now()->toIso8601String(),
        ], $healthy ? 200 : 503);
    }
}
