<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Modules\AuthIdentity\Actions\VerifyDeviceFingerprintAction;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyDeviceFingerprint
{
    public function __construct(
        protected VerifyDeviceFingerprintAction $verifyDeviceFingerprintAction
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $fingerprint = $request->header('X-Device-Fingerprint') ?: $request->input('device_fingerprint');
        $user = $request->user();

        // If the user is authenticated and a fingerprint is provided (or in production where required)
        if ($user && $fingerprint) {
            $this->verifyDeviceFingerprintAction->execute(
                user: $user,
                fingerprintHash: (string) $fingerprint,
                ipAddress: $request->ip(),
                userAgent: $request->userAgent()
            );
        }

        return $next($request);
    }
}
