<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();
    }

    /**
     * Configure application-wide rate limiters for financial integrity and DDoS defense.
     */
    protected function configureRateLimiting(): void
    {
        // Attention playback session interactions (10 per minute per user/IP)
        RateLimiter::for('sessions', function (Request $request) {
            return Limit::perMinute(10)
                ->by($request->user()?->id ?: $request->ip())
                ->response(function (Request $request, array $headers) {
                    return response()->json([
                        'message' => 'Too many playback requests. Please wait a moment before starting or verifying another session.',
                        'retry_after' => $headers['Retry-After'] ?? 60,
                    ], 429, $headers);
                });
        });

        // Financial cashouts & withdrawals (3 per minute per user to prevent concurrency spam)
        RateLimiter::for('payouts', function (Request $request) {
            return Limit::perMinute(3)
                ->by($request->user()?->id ?: $request->ip())
                ->response(function (Request $request, array $headers) {
                    return response()->json([
                        'message' => 'Cashout request rate limit exceeded. Please wait before requesting another withdrawal.',
                        'retry_after' => $headers['Retry-After'] ?? 60,
                    ], 429, $headers);
                });
        });

        // Ad feed browsing (60 requests per minute per user/IP)
        RateLimiter::for('campaign-feed', function (Request $request) {
            return Limit::perMinute(60)
                ->by($request->user()?->id ?: $request->ip())
                ->response(function (Request $request, array $headers) {
                    return response()->json([
                        'message' => 'Feed request rate limit reached. Please slow down.',
                        'retry_after' => $headers['Retry-After'] ?? 60,
                    ], 429, $headers);
                });
        });

        // Campaign mutations (top-ups, campaign creation) - 10 per minute
        RateLimiter::for('campaign-mutations', function (Request $request) {
            return Limit::perMinute(10)
                ->by($request->user()?->id ?: $request->ip())
                ->response(function (Request $request, array $headers) {
                    return response()->json([
                        'message' => 'Campaign management rate limit exceeded. Please wait a moment.',
                        'retry_after' => $headers['Retry-After'] ?? 60,
                    ], 429, $headers);
                });
        });

        // Gateway Webhooks (120 per minute per gateway IP)
        RateLimiter::for('webhooks', function (Request $request) {
            return Limit::perMinute(120)->by($request->ip());
        });

        // Analytics queries (30 per minute per user)
        RateLimiter::for('analytics', function (Request $request) {
            return Limit::perMinute(30)
                ->by($request->user()?->id ?: $request->ip());
        });

        // Telegram start isolates authenticated users (Bearer or cookie) from shared guest IPs (CGNAT/office NAT).
        RateLimiter::for('auth-telegram-start', function (Request $request) {
            $userId = $request->user()?->id ?: $request->user('sanctum')?->id;
            $key = $userId ? "user:{$userId}" : 'ip:' . $request->ip();

            return Limit::perMinute(5)->by($key);
        });

        // Register route-specific limiters so unrelated public or auth routes
        // never share a single IP or user rate-limit bucket across paths.
        $routeLimits = [
            'auth-register' => [10, false],
            'auth-login' => [10, false],
            'auth-forgot-password' => [5, false],
            'auth-reset-password' => [5, false],
            'auth-telegram-status' => [30, false],
            'auth-telegram-webhook' => [60, false],
            'support-contact' => [5, false],
            'auth-change-password' => [5, true],
            'auth-otp-send' => [3, true],
            'auth-otp-verify' => [5, true],
            'auth-me' => [60, true],
            'auth-demographics' => [15, true],
            'auth-logout' => [20, true],
            'kyb-document' => [30, true],
            'video-token' => [20, true],
            'video-stream' => [120, true],
            'session-telemetry' => [30, true],
            'analytics-csv' => [10, true],
            'wallet-overview' => [60, true],
            'admin-payouts' => [30, true],
        ];

        foreach ($routeLimits as $name => [$maxPerMinute, $preferUserKey]) {
            RateLimiter::for($name, function (Request $request) use ($maxPerMinute, $preferUserKey) {
                $key = $preferUserKey
                    ? ($request->user()?->id ?: $request->ip())
                    : $request->ip();

                return Limit::perMinute($maxPerMinute)->by($key);
            });
        }
    }
}
