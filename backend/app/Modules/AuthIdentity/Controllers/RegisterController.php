<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\RegisterViewerAction;
use App\Modules\AuthIdentity\Requests\RegisterRequest;
use App\Modules\AuthIdentity\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

class RegisterController extends Controller
{
    public function __construct(
        private readonly RegisterViewerAction $registerViewerAction
    ) {}

    public function __invoke(RegisterRequest $request): JsonResponse
    {
        $user = $this->registerViewerAction->execute($request->validated());
        $useCookieSession = EnsureFrontendRequestsAreStateful::fromFrontend($request) && $request->hasSession();

        if ($useCookieSession) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();
        }

        $payload = [
            'message' => 'Registration successful. An OTP code has been sent to your phone.',
            'data' => new UserResource($user),
            'auth_mode' => $useCookieSession ? 'cookie' : 'token',
            'dev_otp' => app()->isLocal() ? Cache::get("otp_{$user->phone}") : null,
        ];

        if (! $useCookieSession) {
            $payload['token'] = $user->createToken('auth_token')->plainTextToken;
        }

        return response()->json($payload, 201);
    }
}
