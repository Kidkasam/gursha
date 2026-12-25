<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureSessionMatchesPassword;
use App\Modules\AuthIdentity\Actions\RegisterViewerAction;
use App\Modules\AuthIdentity\Actions\VerifyDeviceFingerprintAction;
use App\Modules\AuthIdentity\Requests\RegisterRequest;
use App\Modules\AuthIdentity\Resources\UserResource;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class RegisterController extends Controller
{
    public function __construct(
        private readonly RegisterViewerAction $registerViewerAction
    ) {}

    public function __invoke(RegisterRequest $request): Response
    {
        try {
            ['user' => $user, 'otp' => $otp] = $this->registerViewerAction->executeWithOtp($request->validated());
        } catch (Throwable $e) {
            Log::error('Registration storage failure', ['error' => $e->getMessage()]);

            return response()->json([
                'message' => 'Registration could not complete file upload cleanly. Please try again.',
            ], 500);
        }
        $useCookieSession = EnsureFrontendRequestsAreStateful::fromFrontend($request) && $request->hasSession();

        if ($useCookieSession) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();
            $request->session()->put(
                EnsureSessionMatchesPassword::SESSION_DIGEST_KEY,
                hash('sha256', (string) $user->password)
            );
        }

        $payload = [
            'message' => 'Registration successful. An OTP code has been sent to your phone.',
            'data' => new UserResource($user),
            'auth_mode' => $useCookieSession ? 'cookie' : 'token',
            'dev_otp' => app()->environment('local', 'testing') ? $otp : null,
        ];

        if (! $useCookieSession) {
            $payload['token'] = $user->createToken('auth_token')->plainTextToken;
        }

        return VerifyDeviceFingerprintAction::attachAttestationCookieIfMissing(
            $request,
            response()->json($payload, 201)
        );
    }
}
