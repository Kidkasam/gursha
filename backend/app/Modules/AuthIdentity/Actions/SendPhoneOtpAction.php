<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Shared\ValueObjects\PhoneNumber;

class SendPhoneOtpAction
{
    public function execute(PhoneNumber $phone): bool
    {
        // TODO: Send OTP via SMS gateway
        return true;
    }
}
