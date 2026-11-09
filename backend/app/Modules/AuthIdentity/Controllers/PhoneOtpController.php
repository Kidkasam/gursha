<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\SendPhoneOtpAction;
use App\Modules\AuthIdentity\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class PhoneOtpController extends Controller
{
    private const MAX_VERIFY_ATTEMPTS = 5;

    private function normalizePhone(?string $phone): string
    {
        $phone = preg_replace('/[\s\-\(\)]+/', '', trim((string) $phone));
        if (str_starts_with($phone, '+251')) {
            return '0' . substr($phone, 4);
        }
        if (str_starts_with($phone, '251')) {
            return '0' . substr($phone, 3);
        }
        if (preg_match('/^[79]\d{8}$/', $phone)) {
            return '0' . $phone;
        }
        return $phone;
    }

    public function send(Request $request, SendPhoneOtpAction $action): JsonResponse
    {
        $phone = $this->normalizePhone($request->input('phone'));
        $request->merge(['phone' => $phone]);

        $request->validate([
            'phone' => ['required', 'string', 'regex:/^0[79]\d{8}$/'],
        ]);

        $otp = $action->execute($phone);

        return response()->json([
            'message' => 'OTP sent successfully.',
            'dev_otp' => app()->environment('local', 'testing') ? $otp : null,
        ], 200);
    }

    public function verify(Request $request): JsonResponse
    {
        $phone = $this->normalizePhone($request->input('phone'));
        $request->merge(['phone' => $phone]);

        $request->validate([
            'phone' => ['required', 'string', 'regex:/^0[79]\d{8}$/'],
            'code'  => ['required', 'string', 'size:6'],
        ]);

        $phone = $request->input('phone');
        $code = $request->input('code');

        // Brute-force protection: Lock out after max failed attempts
        $attemptKey = "otp_attempts_{$phone}";
        $attempts = (int) Cache::get($attemptKey, 0);

        if ($attempts >= self::MAX_VERIFY_ATTEMPTS) {
            Cache::forget("otp_{$phone}");
            return response()->json([
                'message' => 'Too many invalid attempts. For your security, this OTP has been invalidated. Please request a new one.',
            ], 429);
        }

        $cachedOtp = Cache::get("otp_{$phone}");

        if (! $cachedOtp || $cachedOtp !== $code) {
            Cache::put($attemptKey, $attempts + 1, now()->addMinutes(5));

            $remaining = self::MAX_VERIFY_ATTEMPTS - ($attempts + 1);
            return response()->json([
                'message' => "Invalid or expired OTP code. {$remaining} attempt(s) remaining.",
            ], 422);
        }

        // Clean up OTP and attempt cache on success
        Cache::forget("otp_{$phone}");
        Cache::forget($attemptKey);

        $user = User::where('phone', $phone)->first();
        if ($user) {
            $user->update(['phone_verified_at' => now()]);
        }

        return response()->json([
            'message' => 'Phone verified successfully.',
            'phone' => $phone,
            'is_verified' => true,
        ], 200);
    }
}
