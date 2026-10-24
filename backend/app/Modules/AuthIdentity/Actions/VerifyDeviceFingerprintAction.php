<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Models\User;

class VerifyDeviceFingerprintAction
{
    public function execute(User $user, string $fingerprintHash): bool
    {
        // TODO: Validate device fingerprint
        return true;
    }
}
