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

        if (Cache::has("otp_cooldown_{$phone}")) {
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
            'code'  => ['required', 'string', 'size:6'],
        ]);

        if (! $user || PhoneNumberNormalizer::toLocal((string) $user->phone) !== $phone) {
            return response()->json([
                'message' => 'You can only verify your own registered phone number.',
            ], 403);
        }

        $phone = $request->input('phone');
        $code = (string) $request->input('code');

        // Brute-force protection: Lock out after max failed attempts
        $attemptKey = "otp_attempts_{$phone}";
        $attempts = (int) Cache::get($attemptKey, 0);

        if ($attempts >= self::MAX_VERIFY_ATTEMPTS) {
            Cache::forget("otp_hash_{$phone}");
            return response()->json([
                'message' => 'Too many invalid attempts. For your security, this OTP has been invalidated. Please request a new one.',
            ], 429);
        }

        $cachedHash = (string) Cache::get("otp_hash_{$phone}", '');
        $providedHash = hash_hmac('sha256', $code, (string) config('app.key'));

        if ($cachedHash === '' || ! hash_equals($cachedHash, $providedHash)) {
            Cache::put($attemptKey, $attempts + 1, now()->addMinutes(5));

            $remaining = self::MAX_VERIFY_ATTEMPTS - ($attempts + 1);
            return response()->json([
                'message' => "Invalid or expired OTP code. {$remaining} attempt(s) remaining.",
            ], 422);
        }

        // Clean up OTP, cooldown, and attempt cache on success
        Cache::forget("otp_hash_{$phone}");
        Cache::forget("otp_cooldown_{$phone}");
        Cache::forget($attemptKey);

        $user->update(['phone_verified_at' => now()]);

        return response()->json([
            'message' => 'Phone verified successfully.',
            'phone' => $phone,
            'is_verified' => true,
        ], 200);
    }
}
