<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnforceDailyAdCap
{
    /**
     * Default number of completed rewarded ads a user can watch per day.
     */
    public const DEFAULT_DAILY_CAP = 15;

    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     * @param  int|string|null  $customCap Optional daily cap parameter (e.g. 'ad.cap:20')
     */
    public function handle(Request $request, Closure $next, int|string|null $customCap = null): Response
    {
        $user = $request->user();

        // If unauthenticated, allow following middlewares (like auth:sanctum) to handle authorization
        if (! $user) {
            return $next($request);
        }

        $dailyCap = $customCap !== null && is_numeric($customCap)
            ? (int) $customCap
            : (int) config('services.ads.daily_cap', self::DEFAULT_DAILY_CAP);

        $completedCountToday = AdInteraction::query()
            ->where('user_id', $user->id)
            ->where('completed', true)
            ->whereDate('created_at', today())
            ->count();

        if ($completedCountToday >= $dailyCap) {
            $resetsAt = now()->endOfDay()->addSecond();

            return new JsonResponse([
                'message'       => "Daily ad viewing limit reached ({$dailyCap}/{$dailyCap} ads). Please return tomorrow for new rewarded campaigns.",
                'current_count' => $completedCountToday,
                'daily_cap'     => $dailyCap,
                'resets_at'     => $resetsAt->toIso8601String(),
            ], Response::HTTP_TOO_MANY_REQUESTS);
        }

        return $next($request);
    }
}
