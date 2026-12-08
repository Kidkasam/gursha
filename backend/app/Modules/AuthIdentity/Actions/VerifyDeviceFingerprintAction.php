<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Models\DeviceFingerprint;
use App\Modules\AuthIdentity\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class VerifyDeviceFingerprintAction
{
    public const MAX_ACCOUNTS_PER_DEVICE = 2;

    public static function isValidFormat(string $hash): bool
    {
        return preg_match('/^[A-Za-z0-9_.:-]{16,128}$/', $hash) === 1;
    }

    /**
     * Verify that the device fingerprint is valid and does not exceed
     * the maximum permitted accounts per physical hardware device (Sybil protection).
     *
     * @throws HttpException
     */
    public function execute(
        User $user,
        string $fingerprintHash,
        ?string $ipAddress = null,
        ?string $userAgent = null,
        ?string $deviceModel = null
    ): bool {
        $cleanHash = trim($fingerprintHash);

        // Fail closed across all environments when fingerprint is absent or malformed
        if (! self::isValidFormat($cleanHash)) {
            throw new HttpException(422, 'Valid X-Device-Fingerprint header is required for verified interactions.');
        }

        // 1. Check if this user is already registered on this physical hardware device
        $existingUserRecord = DeviceFingerprint::where('user_id', $user->id)
            ->where('fingerprint_hash', $cleanHash)
            ->first();

        if ($existingUserRecord) {
            $existingUserRecord->update([
                'last_seen_at' => now(),
                'ip_address' => $ipAddress ?? $existingUserRecord->ip_address,
                'user_agent' => $userAgent ?? $existingUserRecord->user_agent,
            ]);

            return true;
        }

        return Cache::lock("device_fp_bind:{$cleanHash}", 5)->block(5, function () use (
            $user,
            $cleanHash,
            $ipAddress,
            $userAgent,
            $deviceModel
        ): bool {
            return DB::transaction(function () use (
                $user,
                $cleanHash,
                $ipAddress,
                $userAgent,
                $deviceModel
            ): bool {
                $existing = DeviceFingerprint::where('user_id', $user->id)
                    ->where('fingerprint_hash', $cleanHash)
                    ->lockForUpdate()
                    ->first();

                if ($existing) {
                    $existing->update([
                        'last_seen_at' => now(),
                        'ip_address' => $ipAddress ?? $existing->ip_address,
                        'user_agent' => $userAgent ?? $existing->user_agent,
                    ]);

                    return true;
                }

                // 2. Count distinct user accounts already registered to this physical hardware device
                $associatedAccountsCount = DeviceFingerprint::where('fingerprint_hash', $cleanHash)
                    ->distinct('user_id')
                    ->count('user_id');

                if ($associatedAccountsCount >= self::MAX_ACCOUNTS_PER_DEVICE) {
                    throw new HttpException(
                        403,
                        sprintf(
                            'Device limit reached: This physical device is already associated with %d viewer accounts. Maximum allowed is %d.',
                            $associatedAccountsCount,
                            self::MAX_ACCOUNTS_PER_DEVICE
                        )
                    );
                }

                // 3. Bind new user account to this hardware fingerprint
                DeviceFingerprint::create([
                    'user_id' => $user->id,
                    'fingerprint_hash' => $cleanHash,
                    'device_model' => $deviceModel,
                    'ip_address' => $ipAddress,
                    'user_agent' => $userAgent,
                    'last_seen_at' => now(),
                ]);

                return true;
            });
        });
    }
}
