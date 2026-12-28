<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Models\DeviceFingerprint;
use App\Modules\AuthIdentity\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

class VerifyDeviceFingerprintAction
{
    public const MAX_ACCOUNTS_PER_DEVICE = 2;

    public const MAX_DISTINCT_FINGERPRINTS_PER_IP_HOURLY = 15;

    public const DEVICE_ATTESTATION_COOKIE = 'gursha_device_id';

    public static function isValidFormat(string $hash): bool
    {
        if (str_starts_with($hash, 'srv_')) {
            return false;
        }

        return preg_match('/^[A-Za-z0-9_.:-]{16,128}$/', $hash) === 1;
    }

    /**
     * Verify the signed HttpOnly device attestation cookie and return the internal server device hash.
     */
    public static function extractServerDeviceHash(?string $cookieValue): ?string
    {
        if (! is_string($cookieValue) || ! str_contains($cookieValue, '.')) {
            return null;
        }

        [$deviceToken, $signature] = explode('.', trim($cookieValue), 2);
        if (preg_match('/^[a-f0-9]{32}$/', $deviceToken) !== 1 || ! preg_match('/^[a-f0-9]{64}$/', $signature)) {
            return null;
        }

        $expectedSig = hash_hmac('sha256', $deviceToken, (string) config('app.key'));
        if (! hash_equals($expectedSig, $signature)) {
            return null;
        }

        return 'srv_' . substr(hash_hmac('sha256', $deviceToken, (string) config('app.key') . '|device_attestation'), 0, 28);
    }

    /**
     * Mint a new HMAC-signed device attestation cookie payload and its internal server hash.
     *
     * @return array{value: string, server_hash: string, cookie: Cookie}
     */
    public static function mintSignedCookie(Request $request): array
    {
        $deviceToken = bin2hex(random_bytes(16));
        $signature = hash_hmac('sha256', $deviceToken, (string) config('app.key'));
        $cookieValue = "{$deviceToken}.{$signature}";
        $serverHash = (string) self::extractServerDeviceHash($cookieValue);

        $cookie = cookie(
            name: self::DEVICE_ATTESTATION_COOKIE,
            value: $cookieValue,
            minutes: 60 * 24 * 365,
            path: '/',
            domain: null,
            secure: $request->isSecure(),
            httpOnly: true,
            raw: false,
            sameSite: 'lax'
        );

        return [
            'value' => $cookieValue,
            'server_hash' => $serverHash,
            'cookie' => $cookie,
        ];
    }

    public static function attachAttestationCookieIfMissing(Request $request, Response $response): Response
    {
        $raw = $request->cookie(self::DEVICE_ATTESTATION_COOKIE);
        if (self::extractServerDeviceHash(is_string($raw) ? $raw : null) !== null) {
            return $response;
        }

        $minted = self::mintSignedCookie($request);
        $response->headers->setCookie($minted['cookie']);

        return $response;
    }

    /**
     * Verify that the device fingerprint (and server-bound attestation cookie) are valid and
     * do not exceed the maximum permitted accounts per physical hardware device (Sybil protection).
     *
     * @throws HttpException
     */
    public function execute(
        User $user,
        string $fingerprintHash,
        ?string $ipAddress = null,
        ?string $userAgent = null,
        ?string $deviceModel = null,
        ?string $serverDeviceHash = null
    ): bool {
        $cleanHash = trim($fingerprintHash);

        if (! self::isValidFormat($cleanHash)) {
            throw new HttpException(422, 'Valid X-Device-Fingerprint header is required for verified interactions.');
        }

        $hashesToCheck = array_values(array_unique(array_filter([$cleanHash, $serverDeviceHash])));

        // Guard against scripted fingerprint header rotation from a single IP
        if ($ipAddress !== null && $ipAddress !== '') {
            $alreadyKnownForUser = DeviceFingerprint::where('user_id', $user->id)
                ->where('fingerprint_hash', $cleanHash)
                ->exists();

            if (! $alreadyKnownForUser) {
                $ipRotationKey = 'device_fp_ip_hashes:' . hash('sha256', $ipAddress);
                $maxFingerprintsPerIp = max(
                    1,
                    (int) config(
                        'services.ads.max_fingerprints_per_ip_hourly',
                        self::MAX_DISTINCT_FINGERPRINTS_PER_IP_HOURLY
                    )
                );
                $fingerprintDigest = hash('sha256', $cleanHash);

                $allowed = Cache::lock("{$ipRotationKey}:lock", 5)->block(3, static function () use (
                    $ipRotationKey,
                    $fingerprintDigest,
                    $maxFingerprintsPerIp
                ): bool {
                    /** @var list<string> $seenHashes */
                    $seenHashes = Cache::get($ipRotationKey, []);
                    if (! is_array($seenHashes)) {
                        $seenHashes = [];
                    }

                    if (in_array($fingerprintDigest, $seenHashes, true)) {
                        return true;
                    }

                    if (count($seenHashes) >= $maxFingerprintsPerIp) {
                        return false;
                    }

                    $seenHashes[] = $fingerprintDigest;
                    Cache::put($ipRotationKey, $seenHashes, now()->addHour());

                    return true;
                });

                if (! $allowed) {
                    throw new HttpException(429, 'Too many distinct device fingerprints detected from this network. Please wait before trying again.');
                }
            }
        }

        $sortedLockHashes = $hashesToCheck;
        sort($sortedLockHashes, SORT_STRING);

        $bindTransaction = function () use (
            $user,
            $hashesToCheck,
            $ipAddress,
            $userAgent,
            $deviceModel
        ): bool {
            return DB::transaction(function () use (
                $user,
                $hashesToCheck,
                $ipAddress,
                $userAgent,
                $deviceModel
            ): bool {
                // Count OTHER distinct users bound to either client hardware hash or server attestation hash
                $otherAccountsCount = DeviceFingerprint::query()
                    ->whereIn('fingerprint_hash', $hashesToCheck)
                    ->where('user_id', '!=', $user->id)
                    ->distinct('user_id')
                    ->count('user_id');

                if ($otherAccountsCount >= self::MAX_ACCOUNTS_PER_DEVICE) {
                    throw new HttpException(
                        403,
                        sprintf(
                            'Device limit reached: This physical device is already associated with %d viewer accounts. Maximum allowed is %d.',
                            $otherAccountsCount,
                            self::MAX_ACCOUNTS_PER_DEVICE
                        )
                    );
                }

                foreach ($hashesToCheck as $hashToBind) {
                    $existing = DeviceFingerprint::query()
                        ->where('user_id', $user->id)
                        ->where('fingerprint_hash', $hashToBind)
                        ->lockForUpdate()
                        ->first();

                    if ($existing) {
                        $existing->update([
                            'last_seen_at' => now(),
                            'ip_address' => $ipAddress ?? $existing->ip_address,
                            'user_agent' => $userAgent ?? $existing->user_agent,
                        ]);
                    } else {
                        DeviceFingerprint::create([
                            'user_id' => $user->id,
                            'fingerprint_hash' => $hashToBind,
                            'device_model' => $deviceModel,
                            'ip_address' => $ipAddress,
                            'user_agent' => $userAgent,
                            'last_seen_at' => now(),
                        ]);
                    }
                }

                return true;
            });
        };

        $pipeline = $bindTransaction;
        foreach (array_reverse($sortedLockHashes) as $lockHash) {
            $next = $pipeline;
            $pipeline = static fn (): bool => Cache::lock('device_fp_bind:' . hash('sha256', $lockHash), 5)->block(5, $next);
        }

        return $pipeline();
    }
}
