<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\SendPhoneOtpAction;
use App\Modules\AuthIdentity\Support\PhoneNumberNormalizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class PhoneOtpController extends Controller
{
    private const MAX_VERIFY_ATTEMPTS = 5;

    private const MAX_HOURLY_FAILURES = 15;

    public function send(Request $request, SendPhoneOtpAction $action): JsonResponse
    {
        $user = $request->user();
        $phone = PhoneNumberNormalizer::toLocal($request->input('phone'));
        $request->merge(['phone' => $phone]);

        $request->validate([
            'phone' => ['required', 'string', 'regex:/^0[79]\d{8}$/'],
        ]);

        if (! $user || PhoneNumberNormalizer::toLocal((string) $user->phone) !== $phone) {
            return response()->json([
                'message' => 'You can only request verification codes for your registered phone number.',
            ], 403);
        }

        if ((int) Cache::get("otp_total_failures_{$phone}", 0) >= self::MAX_HOURLY_FAILURES) {
            return response()->json([
                'message' => 'Too many failed OTP attempts. Verification is temporarily locked for 1 hour.',
            ], 429);
        }

        $cooldownUntil = Cache::get("otp_cooldown_{$phone}");
        if ($cooldownUntil === true || (is_numeric($cooldownUntil) && (int) $cooldownUntil > now()->timestamp)) {
            return response()->json([
                'message' => 'Please wait 60 seconds before requesting another verification code.',
            ], 429);
        }

        $otp = $action->execute($phone);

        return response()->json([
            'message' => 'OTP sent successfully.',
            'dev_otp' => app()->environment('local', 'testing') ? $otp : null,
        ], 200);
    }

    public function verify(Request $request): JsonResponse
    {
        $user = $request->user();
        $phone = PhoneNumberNormalizer::toLocal($request->input('phone'));
        $request->merge(['phone' => $phone]);

        $request->validate([
            'phone' => ['required', 'string', 'regex:/^0[79]\d{8}$/'],
            'code' => ['required', 'string', 'size:6'],
        ]);

        if (! $user || PhoneNumberNormalizer::toLocal((string) $user->phone) !== $phone) {
            return response()->json([
                'message' => 'You can only verify your own registered phone number.',
            ], 403);
        }

        $phone = $request->input('phone');
        $code = (string) $request->input('code');

        // Brute-force protection: Enforce both per-code attempts and cumulative cross-resend lockouts
        $attemptKey = "otp_attempts_{$phone}";
        $hourlyKey = "otp_total_failures_{$phone}";
        $attempts = (int) Cache::get($attemptKey, 0);
        $hourlyFailures = (int) Cache::get($hourlyKey, 0);

        if ($hourlyFailures >= self::MAX_HOURLY_FAILURES) {
            Cache::forget("otp_hash_{$phone}");

            return response()->json([
                'message' => 'Too many failed OTP attempts. Verification is temporarily locked for 1 hour.',
            ], 429);
        }

        if ($attempts >= self::MAX_VERIFY_ATTEMPTS) {
            Cache::forget("otp_hash_{$phone}");

            return response()->json([
                'message' => 'Too many invalid attempts. For your security, this OTP has been invalidated. Please request a new one.',
            ], 429);
        }

        $cachedHash = (string) Cache::get("otp_hash_{$phone}", '');
        $providedHash = hash_hmac('sha256', $code, (string) config('app.key'));

        if ($cachedHash === '' || ! hash_equals($cachedHash, $providedHash)) {
            Cache::add($attemptKey, 0, now()->addMinutes(5));
            $newAttempts = (int) Cache::increment($attemptKey);

            Cache::add($hourlyKey, 0, now()->addMinutes(60));
            $newHourlyFailures = (int) Cache::increment($hourlyKey);

            if ($newHourlyFailures >= self::MAX_HOURLY_FAILURES) {
                Cache::forget("otp_hash_{$phone}");

                return response()->json([
                    'message' => 'Too many failed OTP attempts. Verification is temporarily locked for 1 hour.',
                ], 429);
            }

            if ($newAttempts >= self::MAX_VERIFY_ATTEMPTS) {
                Cache::forget("otp_hash_{$phone}");
            }

            $remaining = max(0, self::MAX_VERIFY_ATTEMPTS - $newAttempts);

            return response()->json([
                'message' => "Invalid or expired OTP code. {$remaining} attempt(s) remaining.",
            ], 422);
        }

        // Clean up OTP, cooldown, and attempt counters on success
        Cache::forget("otp_hash_{$phone}");
        Cache::forget("otp_cooldown_{$phone}");
        Cache::forget($attemptKey);
        Cache::forget($hourlyKey);

        $user->forceFill(['phone_verified_at' => now()])->save();

        return response()->json([
            'message' => 'Phone verified successfully.',
            'phone' => $phone,
            'is_verified' => true,
        ], 200);
    }
}
