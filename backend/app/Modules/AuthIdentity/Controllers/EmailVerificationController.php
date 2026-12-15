<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Resources\UserResource;
use App\Modules\AuthIdentity\Services\EmailVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EmailVerificationController extends Controller
{
    public function send(Request $request, EmailVerificationService $verificationService): JsonResponse
    {
        $user = $request->user();

        if (! $user || empty($user->email)) {
            return response()->json([
                'message' => 'Please add a recovery email address to your profile before verifying.',
            ], 422);
        }

        $result = $verificationService->sendVerification($user, respectCooldown: true);

        if ($result['already_verified']) {
            return response()->json([
                'message' => 'Your email address is already verified.',
                'email_verified' => true,
            ], 200);
        }

        if ($result['cooldown_active']) {
            return response()->json([
                'message' => 'Please wait 60 seconds before requesting another verification email.',
            ], 429);
        }

        return response()->json([
            'message' => 'Verification email sent cleanly.',
            'email_verified' => false,
            'dev_verify_url' => $result['dev_verify_url'],
        ], 200);
    }

    public function verify(Request $request, EmailVerificationService $verificationService): JsonResponse
    {
        $validated = $request->validate([
            'uid' => ['required', 'integer', 'min:1'],
            'email' => ['required', 'email', 'max:255'],
            'token' => ['required', 'string', 'size:64'],
        ]);

        $verifiedUser = $verificationService->verifyToken(
            userId: (int) $validated['uid'],
            email: (string) $validated['email'],
            plainToken: (string) $validated['token'],
            request: $request
        );

        if (! $verifiedUser) {
            return response()->json([
                'message' => 'Email verification link is invalid or has expired.',
            ], 422);
        }

        return response()->json([
            'message' => 'Email address verified successfully.',
            'email_verified' => true,
            'data' => new UserResource($verifiedUser),
        ], 200);
    }
}
