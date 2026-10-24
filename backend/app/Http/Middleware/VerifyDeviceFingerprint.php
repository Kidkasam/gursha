<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyDeviceFingerprint
{
    public function handle(Request $request, Closure $next): Response
    {
        // TODO: Verify device fingerprint hash
        return $next($request);
    }
}
