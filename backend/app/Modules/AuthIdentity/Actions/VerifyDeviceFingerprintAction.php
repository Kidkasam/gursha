<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Models\DeviceFingerprint;
use App\Modules\AuthIdentity\Models\User;
use Symfony\Component\HttpKernel\Exception\HttpException;

class VerifyDeviceFingerprintAction
{
    public const MAX_ACCOUNTS_PER_DEVICE = 2;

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

        // If no fingerprint provided or running in dev fallback, normalize or permit if local
        if (empty($cleanHash)) {
            if (app()->environment('local', 'testing')) {
                return true;
            }
            throw new HttpException(400, 'Device fingerprint header is required for verified interactions.');
        }

        // 1. Check if this user is already registered on this physical hardware device
        $existingUserRecord = DeviceFingerprint::where('user_id', $user->id)
            ->where('fingerprint_hash', $cleanHash)
            ->first();

        if ($existingUserRecord) {
            $existingUserRecord->update([
                'last_seen_at' => now(),
                'ip_address'   => $ipAddress ?? $existingUserRecord->ip_address,
                'user_agent'   => $userAgent ?? $existingUserRecord->user_agent,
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
            'user_id'          => $user->id,
            'fingerprint_hash' => $cleanHash,
            'device_model'     => $deviceModel,
            'ip_address'       => $ipAddress,
            'user_agent'       => $userAgent,
            'last_seen_at'     => now(),
        ]);

        return true;
    }
}
