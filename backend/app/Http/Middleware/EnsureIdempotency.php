<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class EnsureIdempotency
{
    private const DEFAULT_TTL_SECONDS = 86400; // 24 hours
    private const IN_PROGRESS_LOCK_TTL = 30;   // 30 seconds max lock for in-flight requests

    public function handle(Request $request, Closure $next): Response
    {
        // Only enforce idempotency on state-mutating requests (POST, PUT, PATCH, DELETE)
        if ($request->isMethodSafe()) {
            return $next($request);
        }

        $idempotencyKey = $request->header('Idempotency-Key') ?? $request->header('X-Idempotency-Key');

        // If no idempotency key is supplied, proceed normally
        if (empty($idempotencyKey)) {
            return $next($request);
        }

        $userId = $request->user()?->id ?? 'guest';
        $cacheKey = "idempotency:{$userId}:{$idempotencyKey}";
        $lockKey = "lock:{$cacheKey}";

        // 1. Check if a finalized response is already cached for this idempotency key
        $cachedResponse = Cache::get($cacheKey);
        if ($cachedResponse !== null && is_array($cachedResponse)) {
            return new JsonResponse(
                $cachedResponse['data'],
                $cachedResponse['status'],
                array_merge($cachedResponse['headers'] ?? [], [
                    'X-Cache-Lookup' => 'HIT-IDEMPOTENT',
                ])
            );
        }

        // 2. Concurrency lock: Prevent simultaneous duplicate in-flight executions
        $acquired = Cache::add($lockKey, 'in_progress', self::IN_PROGRESS_LOCK_TTL);
        if (! $acquired) {
            return new JsonResponse([
                'message' => 'A request with this idempotency key is currently being processed. Please retry shortly.',
            ], Response::HTTP_CONFLICT);
        }

        try {
            $response = $next($request);

            // 3. Cache successful JSON responses
            if ($response instanceof JsonResponse && $response->isSuccessful()) {
                Cache::put($cacheKey, [
                    'status'  => $response->getStatusCode(),
                    'data'    => json_decode($response->getContent(), true),
                    'headers' => ['Content-Type' => 'application/json'],
                ], self::DEFAULT_TTL_SECONDS);
            }

            return $response;
        } finally {
            // Release the in-progress concurrency lock
            Cache::forget($lockKey);
        }
    }
}
