<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Services\SmsGatewayService;
use Illuminate\Support\Facades\Cache;

class SendPhoneOtpAction
{
    public function __construct(
        protected SmsGatewayService $smsGateway
    ) {}

    public function execute(string $phone): string
    {
        $code = app()->environment('local', 'testing') ? '123456' : (string) random_int(100000, 999999);

        // Store OTP in cache for 5 minutes and reset attempt tracker
        Cache::put("otp_{$phone}", $code, now()->addMinutes(5));
        Cache::forget("otp_attempts_{$phone}");

        // Dispatch via SMS gateway
        $this->smsGateway->send(
            $phone,
            "Your Gursha verification code is: {$code}. Valid for 5 minutes."
        );

        return $code;
    }
}
