<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Support\PhoneNumberNormalizer;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class AuthenticateUserAction
{
    private const MAX_FAILED_ATTEMPTS = 5;

    private const LOCKOUT_SECONDS = 300;

    public function verifyCredentials(array $credentials): User
    {
        $phone = $credentials['phone'];
        $localPhone = PhoneNumberNormalizer::toLocal($phone);
        $throttleKey = "login_failed:{$localPhone}";

        if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_FAILED_ATTEMPTS)) {
            $retryAfter = RateLimiter::availableIn($throttleKey);
            throw new HttpResponseException(response()->json([
                'message' => "Too many failed login attempts. Please wait {$retryAfter} seconds before trying again.",
                'retry_after' => $retryAfter,
            ], 429));
        }

        $altPhone = str_starts_with($phone, '0')
            ? '+251' . substr($phone, 1)
            : (str_starts_with($phone, '+251') ? '0' . substr($phone, 4) : $phone);

        $user = User::where('phone', $phone)->orWhere('phone', $altPhone)->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            RateLimiter::hit($throttleKey, self::LOCKOUT_SECONDS);

            throw ValidationException::withMessages([
                'phone' => ['The provided credentials do not match our records.'],
            ]);
        }

        if ($user->isSuspended()) {
            throw new HttpResponseException(response()->json([
                'message' => 'This account has been suspended. Please contact Gursha support.',
            ], 403));
        }

        RateLimiter::clear($throttleKey);

        return $user;
    }

    public function execute(array $credentials, bool $issueToken = true): array
    {
        $user = $this->verifyCredentials($credentials);
        $token = $issueToken ? $user->createToken('auth-token')->plainTextToken : null;

        return [
            'user' => $user,
            'token' => $token,
        ];
    }
}
