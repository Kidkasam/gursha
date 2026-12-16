<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureSessionMatchesPassword
{
    public const SESSION_DIGEST_KEY = 'gursha_pwd_digest';

    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->hasSession()) {
            return $next($request);
        }

        $sessionDigest = $request->session()->get(self::SESSION_DIGEST_KEY);
        if (! is_string($sessionDigest) || $sessionDigest === '') {
            return $next($request);
        }

        $user = $request->user('web') ?? $request->user();
        if (! $user) {
            return $next($request);
        }

        if (method_exists($user, 'isSuspended') && $user->isSuspended()) {
            if (Auth::guard('web')->check()) {
                Auth::guard('web')->logout();
            }
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json([
                'message' => 'This account has been suspended.',
            ], Response::HTTP_FORBIDDEN);
        }

        $currentDigest = hash('sha256', (string) $user->password);
        if (! hash_equals($sessionDigest, $currentDigest)) {
            if (Auth::guard('web')->check()) {
                Auth::guard('web')->logout();
            }
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json([
                'message' => 'Your session expired after a password change. Please sign in again.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        return $next($request);
    }
}
