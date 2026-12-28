<?php

declare(strict_types=1);

namespace App\Shared\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Throwable;

use function Illuminate\Support\defer;

class ErrorReporter
{
    public static function reportThrowable(Throwable $exception, ?Request $request = null): void
    {
        $webhookUrl = trim((string) config('services.monitoring.error_webhook_url', ''));
        if ($webhookUrl === '') {
            return;
        }

        $fingerprint = sha1(implode('|', [
            $exception::class,
            $exception->getFile(),
            (string) $exception->getLine(),
        ]));

        // Prevent webhook storms if an endpoint loops or drops rapidly.
        if (! Cache::add("monitoring:err:{$fingerprint}", true, now()->addMinutes(2))) {
            return;
        }

        $env = app()->environment();
        $appName = (string) config('app.name', 'Gursha');
        $path = $request ? $request->method() . ' ' . $request->path() : 'cli';
        $correlationId = $request ? (string) ($request->header('X-Request-Id') ?? '') : '';
        $summary = sprintf(
            '[%s/%s] %s: %s (%s:%d) [%s]',
            $appName,
            $env,
            class_basename($exception),
            mb_substr($exception->getMessage(), 0, 240),
            basename($exception->getFile()),
            $exception->getLine(),
            $path
        );

        self::dispatchWebhook($webhookUrl, $summary, [
            'app' => $appName,
            'environment' => $env,
            'exception' => $exception::class,
            'message' => mb_substr($exception->getMessage(), 0, 500),
            'location' => basename($exception->getFile()) . ':' . $exception->getLine(),
            'path' => $path,
            'correlation_id' => $correlationId !== '' ? $correlationId : null,
            'timestamp' => now()->toIso8601String(),
        ], deferInHttp: $request !== null);
    }

    /**
     * Record a frontend runtime crash report safely without storing PII.
     *
     * @param  array<string, mixed>  $payload
     */
    public static function reportClientError(array $payload, Request $request): void
    {
        $env = app()->environment();
        $message = mb_substr(trim((string) ($payload['message'] ?? 'Unknown client error')), 0, 300);
        $route = mb_substr(trim((string) ($payload['route'] ?? '/')), 0, 160);
        $component = mb_substr(trim((string) ($payload['component'] ?? '')), 0, 120);
        $correlationId = (string) ($request->header('X-Request-Id') ?? '');

        Log::warning('frontend.runtime_error', [
            'message' => $message,
            'route' => $route,
            'component' => $component !== '' ? $component : null,
            'release' => $payload['release'] ?? null,
            'correlation_id' => $correlationId !== '' ? $correlationId : null,
            'user_id' => $request->user()?->id,
        ]);

        $webhookUrl = trim((string) config('services.monitoring.error_webhook_url', ''));
        if ($webhookUrl === '') {
            return;
        }

        $fingerprint = sha1("client|{$route}|{$message}");
        if (! Cache::add("monitoring:client:{$fingerprint}", true, now()->addMinutes(5))) {
            return;
        }

        // Global per-minute webhook cap prevents random client error flooding of ops channels.
        // Uses RateLimiter::hit so counters serialize cleanly and always carry a bounded TTL (safe for Redis).
        $globalLimit = max(1, (int) config('services.monitoring.client_error_webhook_limit_per_min', 5));
        $minuteBucketKey = 'monitoring:client_webhook_global:' . now()->format('YmdHi');
        if (RateLimiter::hit($minuteBucketKey, 120) > $globalLimit) {
            return;
        }

        $summary = sprintf('[%s/%s] Frontend Error on %s: %s', (string) config('app.name', 'Gursha'), $env, $route, $message);
        self::dispatchWebhook($webhookUrl, $summary, [
            'source' => 'frontend',
            'environment' => $env,
            'route' => $route,
            'component' => $component !== '' ? $component : null,
            'message' => $message,
            'correlation_id' => $correlationId !== '' ? $correlationId : null,
            'timestamp' => now()->toIso8601String(),
        ], deferInHttp: true);
    }

    /**
     * @param  array<string, mixed>  $context
     */
    private static function dispatchWebhook(string $url, string $summary, array $context, bool $deferInHttp = true): void
    {
        $sender = static function () use ($url, $summary, $context): void {
            try {
                Http::timeout(2)
                    ->acceptJson()
                    ->post($url, [
                        'text' => $summary,
                        'content' => $summary,
                        'context' => $context,
                    ]);
            } catch (Throwable) {
                // Telemetry failures must never break user requests or exception handlers.
            }
        };

        if ($deferInHttp) {
            defer($sender);

            return;
        }

        $sender();
    }
}
