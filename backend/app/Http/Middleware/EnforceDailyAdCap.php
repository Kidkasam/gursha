<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnforceDailyAdCap
{
    public function handle(Request $request, Closure $next): Response
    {
        // TODO: Enforce daily viewing limits per user
        return $next($request);
    }
}
