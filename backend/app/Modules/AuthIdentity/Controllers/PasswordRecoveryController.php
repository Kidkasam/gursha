<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureSessionMatchesPassword;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Requests\ChangePasswordRequest;
use App\Modules\AuthIdentity\Requests\ForgotPasswordRequest;
use App\Modules\AuthIdentity\Requests\ResetPasswordRequest;
use App\Shared\Services\AuditLogger;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class PasswordRecoveryController extends Controller
{
    public function forgot(ForgotPasswordRequest $request): JsonResponse
    {
        $email = (string) $request->validated('email');
        $user = User::query()->where('email', $email)->first();

        $devResetUrl = null;

        if ($user) {
            $token = Password::broker()->createToken($user);
            $user->sendPasswordResetNotification($token);

            AuditLogger::record(
                action: 'PASSWORD_RESET_REQUESTED',
                targetType: User::class,
                targetId: $user->id,
                payload: ['email' => $user->email],
                request: $request
            );

            if (app()->isLocal() && config('mail.default') === 'log') {
                $devResetUrl = $user->buildPasswordResetUrl($token);
            }
        }

        // Uniform response prevents email enumeration
        return response()->json([
            'message' => 'If an account exists for that email address, password reset instructions have been sent.',
            'dev_reset_url' => $devResetUrl,
        ], 200);
    }

    public function reset(ResetPasswordRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password', 'password_confirmation', 'token');
        $resetUser = null;

        $status = Password::broker()->reset(
            $credentials,
            function (User $user, string $password) use (&$resetUser): void {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                // Revoke active bearer tokens and database web sessions after password recovery
                $user->tokens()->delete();
                $this->purgeUserDatabaseSessions($user->id);

                event(new PasswordReset($user));
                $resetUser = $user;
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json([
                'message' => __($status),
            ], 422);
        }

        if ($resetUser) {
            AuditLogger::record(
                action: 'PASSWORD_RESET_COMPLETED',
                targetType: User::class,
                targetId: $resetUser->id,
                payload: ['email' => $resetUser->email],
                request: $request
            );
        }

        return response()->json([
            'message' => 'Your password has been reset successfully. You can now sign in.',
        ], 200);
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! Hash::check((string) $request->validated('current_password'), $user->password)) {
            return response()->json([
                'message' => 'The current password you entered is incorrect.',
                'errors' => [
                    'current_password' => ['The current password you entered is incorrect.'],
                ],
            ], 422);
        }

        $user->forceFill([
            'password' => (string) $request->validated('password'),
            'remember_token' => Str::random(60),
        ])->save();

        // Keep only the current token (if token auth) and revoke other sessions
        $currentToken = method_exists($user, 'currentAccessToken') ? $user->currentAccessToken() : null;
        if ($currentToken && property_exists($currentToken, 'id')) {
            $user->tokens()->where('id', '!=', $currentToken->id)->delete();
        } else {
            $user->tokens()->delete();
        }

        $currentSessionId = $request->hasSession() ? $request->session()->getId() : null;
        $this->purgeUserDatabaseSessions($user->id, $currentSessionId);

        if ($request->hasSession()) {
            $request->session()->regenerate(true);
            $request->session()->put(
                EnsureSessionMatchesPassword::SESSION_DIGEST_KEY,
                hash('sha256', (string) $user->fresh()->password)
            );
        }

        AuditLogger::record(
            action: 'PASSWORD_CHANGED',
            targetType: User::class,
            targetId: $user->id,
            payload: ['phone' => $user->phone],
            request: $request
        );

        return response()->json([
            'message' => 'Password updated successfully.',
        ], 200);
    }

    private function purgeUserDatabaseSessions(int $userId, ?string $exceptSessionId = null): void
    {
        $table = (string) config('session.table', 'sessions');
        if (! Schema::hasTable($table)) {
            return;
        }

        $query = DB::table($table)->where('user_id', $userId);
        if ($exceptSessionId !== null && $exceptSessionId !== '') {
            $query->where('id', '!=', $exceptSessionId);
        }
        $query->delete();
    }
}
