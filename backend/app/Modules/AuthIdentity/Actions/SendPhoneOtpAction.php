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
        $otpHash = hash_hmac('sha256', $code, (string) config('app.key'));

        // Store only the keyed digest in cache (never plaintext OTP) and start resend cooldown.
        // Only the per-code attempt counter resets here; cumulative failure lockouts persist across resends.
        Cache::put("otp_hash_{$phone}", $otpHash, now()->addMinutes(5));
        Cache::put("otp_cooldown_{$phone}", now()->addSeconds(60)->timestamp, now()->addSeconds(60));
        Cache::forget("otp_attempts_{$phone}");

        // Dispatch via SMS gateway
        $this->smsGateway->send(
            $phone,
            "Your Gursha verification code is: {$code}. Valid for 5 minutes."
        );

        return $code;
    }
}
