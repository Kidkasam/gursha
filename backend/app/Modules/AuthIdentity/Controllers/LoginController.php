<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureSessionMatchesPassword;
use App\Modules\AuthIdentity\Actions\AuthenticateUserAction;
use App\Modules\AuthIdentity\Actions\VerifyDeviceFingerprintAction;
use App\Modules\AuthIdentity\Requests\LoginRequest;
use App\Modules\AuthIdentity\Resources\UserResource;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Symfony\Component\HttpFoundation\Response;

class LoginController extends Controller
{
    public function __construct(
        private readonly AuthenticateUserAction $authenticateUserAction
    ) {}

    public function __invoke(LoginRequest $request): Response
    {
        $useCookieSession = EnsureFrontendRequestsAreStateful::fromFrontend($request) && $request->hasSession();
        $result = $this->authenticateUserAction->execute($request->validated(), issueToken: ! $useCookieSession);

        if ($useCookieSession) {
            Auth::guard('web')->login($result['user']);
            $request->session()->regenerate();
            $request->session()->put(
                EnsureSessionMatchesPassword::SESSION_DIGEST_KEY,
                hash('sha256', (string) $result['user']->password)
            );
        }

        $payload = [
            'message' => 'Logged in successfully.',
            'data' => new UserResource($result['user']),
            'auth_mode' => $useCookieSession ? 'cookie' : 'token',
        ];

        if (! $useCookieSession) {
            $payload['token'] = $result['token'];
        }

        return VerifyDeviceFingerprintAction::attachAttestationCookieIfMissing(
            $request,
            response()->json($payload, 200)
        );
    }
}
