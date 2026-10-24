<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class SendPhoneOtpAction
{
    public function execute(string $phone): string
    {
        $code = app()->isLocal() ? '123456' : (string) random_int(100000, 999999);

        Cache::put("otp_{$phone}", $code, now()->addMinutes(5));

        Log::info("DEV OTP FOR [{$phone}]: {$code}");

        return $code;
    }
}