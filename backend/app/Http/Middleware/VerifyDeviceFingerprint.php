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
        $rawCookie = $request->cookie(VerifyDeviceFingerprintAction::DEVICE_ATTESTATION_COOKIE);
        $serverDeviceHash = VerifyDeviceFingerprintAction::extractServerDeviceHash(is_string($rawCookie) ? $rawCookie : null);
        $mintedCookie = null;

        if ($user) {
            if ($mode === 'required' && ! VerifyDeviceFingerprintAction::isValidFormat($fingerprint)) {
                return response()->json([
                    'message' => 'Valid X-Device-Fingerprint header is required for verified interactions.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            if ($fingerprint !== '') {
                if ($serverDeviceHash === null) {
                    $minted = VerifyDeviceFingerprintAction::mintSignedCookie($request);
                    $serverDeviceHash = $minted['server_hash'];
                    $mintedCookie = $minted['cookie'];
                }

                $this->verifyDeviceFingerprintAction->execute(
                    user: $user,
                    fingerprintHash: $fingerprint,
                    ipAddress: $request->ip(),
                    userAgent: $request->userAgent(),
                    serverDeviceHash: $serverDeviceHash
                );
            }
        }

        $response = $next($request);

        if ($mintedCookie !== null) {
            $response->headers->setCookie($mintedCookie);
        }

        return $response;
    }
}
