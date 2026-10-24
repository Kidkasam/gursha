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
    public function send(Request $request, SendPhoneOtpAction $action): JsonResponse
    {
        $request->validate([
            'phone' => ['required', 'string', 'regex:/^(\+251|0)[79]\d{8}$/'],
        ]);

        $phone = $request->input('phone');
        $otp = $action->execute($phone);

        return response()->json([
            'message' => 'OTP sent successfully.',
            'dev_otp' => app()->isLocal() ? $otp : null,
        ], 200);
    }

    public function verify(Request $request): JsonResponse
    {
        $request->validate([
            'phone' => ['required', 'string', 'regex:/^(\+251|0)[79]\d{8}$/'],
            'code'  => ['required', 'string', 'size:6'],
        ]);

        $phone = $request->input('phone');
        $code = $request->input('code');

        $cachedOtp = Cache::get("otp_{$phone}");

        if (! $cachedOtp || $cachedOtp !== $code) {
            return response()->json([
                'message' => 'Invalid or expired OTP code.',
            ], 422);
        }

        Cache::forget("otp_{$phone}");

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

