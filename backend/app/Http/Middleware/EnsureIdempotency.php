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

    public function handle(Request $request, Closure $next, string $mode = 'optional'): Response
    {
        // Only enforce idempotency on state-mutating requests (POST, PUT, PATCH, DELETE)
        if ($request->isMethodSafe()) {
            return $next($request);
        }

        $idempotencyKey = trim((string) ($request->header('Idempotency-Key') ?? $request->header('X-Idempotency-Key') ?? ''));

        if ($idempotencyKey === '') {
            if ($mode === 'required') {
                return new JsonResponse([
                    'message' => 'Idempotency-Key header is required for this operation.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            return $next($request);
        }

        if (strlen($idempotencyKey) > 128 || preg_match('/^[A-Za-z0-9_.:-]{1,128}$/', $idempotencyKey) !== 1) {
            return new JsonResponse([
                'message' => 'Idempotency-Key header must be 1-128 URL-safe characters.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $userId = $request->user()?->id ?? 'guest';
        $cacheKey = 'idempotency:' . $userId . ':' . hash('sha256', $idempotencyKey);
        $lockKey = "lock:{$cacheKey}";
        $requestHash = $this->computeRequestHash($request);

        // 1. Check if a finalized response is already cached for this idempotency key
        $cachedResponse = Cache::get($cacheKey);
        if ($cachedResponse !== null && is_array($cachedResponse)) {
            $storedHash = (string) ($cachedResponse['request_hash'] ?? '');
            if ($storedHash !== '' && ! hash_equals($storedHash, $requestHash)) {
                return new JsonResponse([
                    'message' => 'Idempotency key cannot be reused with a different request payload.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            return new JsonResponse(
                $cachedResponse['data'],
                $cachedResponse['status'],
                array_merge($cachedResponse['headers'] ?? [], [
                    'X-Cache-Lookup' => 'HIT-IDEMPOTENT',
                ])
            );
        }

        // 2. Concurrency lock: Prevent simultaneous duplicate in-flight executions
        $acquired = Cache::add($lockKey, $requestHash, self::IN_PROGRESS_LOCK_TTL);
        if (! $acquired) {
            return new JsonResponse([
                'message' => 'A request with this idempotency key is currently being processed. Please retry shortly.',
            ], Response::HTTP_CONFLICT);
        }

        try {
            $response = $next($request);

            // 3. Cache successful JSON responses bound to the canonical request hash
            if ($response instanceof JsonResponse && $response->isSuccessful()) {
                Cache::put($cacheKey, [
                    'request_hash' => $requestHash,
                    'status' => $response->getStatusCode(),
                    'data' => json_decode($response->getContent(), true),
                    'headers' => ['Content-Type' => 'application/json'],
                ], self::DEFAULT_TTL_SECONDS);
            }

            return $response;
        } finally {
            // Release the in-progress concurrency lock
            Cache::forget($lockKey);
        }
    }

    private function computeRequestHash(Request $request): string
    {
        $payload = $request->all();
        $this->ksortRecursive($payload);

        return hash('sha256', $request->method() . '|' . $request->path() . '|' . json_encode($payload));
    }

    private function ksortRecursive(array &$data): void
    {
        ksort($data);
        foreach ($data as &$value) {
            if (is_array($value)) {
                $this->ksortRecursive($value);
            }
        }
    }
}
