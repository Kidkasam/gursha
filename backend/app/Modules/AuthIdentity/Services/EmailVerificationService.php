<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Services;

use App\Modules\AuthIdentity\Models\User;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class EmailVerificationService
{
    public const TOKEN_TTL_MINUTES = 60;

    public const COOLDOWN_SECONDS = 60;

    /**
     * Issue a single-use HMAC verification link and dispatch it via queued encrypted mail.
     *
     * @return array{sent: bool, already_verified: bool, cooldown_active: bool, dev_verify_url: ?string}
     */
    public function sendVerification(User $user, bool $respectCooldown = true): array
    {
        $email = strtolower(trim((string) ($user->email ?? '')));
        if ($email === '') {
            return [
                'sent' => false,
                'already_verified' => false,
                'cooldown_active' => false,
                'dev_verify_url' => null,
            ];
        }

        if ($user->hasVerifiedEmail()) {
            return [
                'sent' => false,
                'already_verified' => true,
                'cooldown_active' => false,
                'dev_verify_url' => null,
            ];
        }

        $cooldownKey = "email_verify_cooldown:{$user->id}";
        if ($respectCooldown && Cache::has($cooldownKey)) {
            return [
                'sent' => false,
                'already_verified' => false,
                'cooldown_active' => true,
                'dev_verify_url' => null,
            ];
        }

        $plainToken = Str::random(64);
        $digest = hash_hmac('sha256', $plainToken, (string) config('app.key'));

        Cache::put(
            "email_verify_token:{$user->id}",
            [
                'email' => $email,
                'digest' => $digest,
            ],
            now()->addMinutes(self::TOKEN_TTL_MINUTES)
        );
        Cache::put($cooldownKey, true, now()->addSeconds(self::COOLDOWN_SECONDS));

        $verifyUrl = $this->buildVerificationUrl($user->id, $email, $plainToken);

        try {
            $user->notify(PlatformEventNotification::verifyEmail($verifyUrl, self::TOKEN_TTL_MINUTES));
        } catch (Throwable $e) {
            Log::warning('Unable to queue email verification notification', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);
        }

        $devUrl = (app()->isLocal() && config('mail.default') === 'log') ? $verifyUrl : null;

        return [
            'sent' => true,
            'already_verified' => false,
            'cooldown_active' => false,
            'dev_verify_url' => $devUrl,
        ];
    }

    /**
     * Validate and consume an email verification token cleanly.
     */
    public function verifyToken(int $userId, string $email, string $plainToken, ?Request $request = null): ?User
    {
        $normalizedEmail = strtolower(trim($email));
        $user = User::find($userId);

        if (! $user || strtolower((string) ($user->email ?? '')) !== $normalizedEmail || $normalizedEmail === '') {
            return null;
        }

        $cacheKey = "email_verify_token:{$user->id}";
        $stored = Cache::get($cacheKey);

        if (! is_array($stored)) {
            return null;
        }

        $storedEmail = (string) ($stored['email'] ?? '');
        $storedDigest = (string) ($stored['digest'] ?? '');
        $providedDigest = hash_hmac('sha256', $plainToken, (string) config('app.key'));

        if ($storedEmail !== $normalizedEmail || $storedDigest === '' || ! hash_equals($storedDigest, $providedDigest)) {
            return null;
        }

        Cache::forget($cacheKey);
        Cache::forget("email_verify_cooldown:{$user->id}");

        $user->forceFill([
            'email_verified_at' => now(),
        ])->save();

        AuditLogger::record(
            action: 'EMAIL_VERIFIED',
            targetType: User::class,
            targetId: $user->id,
            payload: ['email' => $normalizedEmail],
            request: $request
        );

        return $user->fresh();
    }

    public function buildVerificationUrl(int $userId, string $email, string $plainToken): string
    {
        $frontendUrl = rtrim((string) (config('services.chapa.frontend_url') ?: config('app.url')), '/');

        return "{$frontendUrl}/verify-email?uid={$userId}&token=" . urlencode($plainToken) . '&email=' . urlencode($email);
    }
}
