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

    public function handle(Request $request, Closure $next, string $mode = 'optional'): Response
    {
        $fingerprint = trim((string) ($request->header('X-Device-Fingerprint') ?: $request->input('device_fingerprint', '')));
        $user = $request->user();

        if ($user) {
            if ($mode === 'required' && ! VerifyDeviceFingerprintAction::isValidFormat($fingerprint)) {
                return response()->json([
                    'message' => 'Valid X-Device-Fingerprint header is required for verified interactions.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            if ($fingerprint !== '') {
                $this->verifyDeviceFingerprintAction->execute(
                    user: $user,
                    fingerprintHash: $fingerprint,
                    ipAddress: $request->ip(),
                    userAgent: $request->userAgent()
                );
            }
        }

        return $next($request);
    }
}
