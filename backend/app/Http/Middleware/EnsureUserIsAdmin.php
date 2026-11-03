<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Shared\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ($user->role !== UserRole::ADMIN && (! method_exists($user, 'isAdmin') || ! $user->isAdmin()))) {
            return response()->json([
                'message' => 'Unauthorized. Administrator access required.',
            ], 403);
        }

        return $next($request);
    }
}

