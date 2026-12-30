<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Services\TelegramVerificationService;
use App\Modules\AuthIdentity\Support\PhoneNumberNormalizer;
use App\Shared\Rules\TurnstileRule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;

class TelegramAuthController extends Controller
{
    public function start(Request $request, TelegramVerificationService $telegram): JsonResponse
    {
        $phone = PhoneNumberNormalizer::toLocal($request->input('phone'));
        $request->merge(['phone' => $phone]);

        $request->validate([
            'phone' => ['required', 'string', 'regex:/^0[79]\d{8}$/'],
            'turnstile_token' => [
                Rule::requiredIf(fn () => config('services.cloudflare.turnstile_enabled', true) && ! app()->runningUnitTests() && ! $request->user('sanctum')),
                new TurnstileRule,
            ],
        ]);

        if ($authUser = $request->user('sanctum')) {
            if (PhoneNumberNormalizer::toLocal((string) $authUser->phone) !== $phone) {
                return response()->json([
                    'message' => 'You can only request Telegram phone verification for your own account phone number.',
                ], 403);
            }
        }

        if ($authUser !== null) {
            $rateKey = "telegram_start:user:{$authUser->id}:{$phone}";
            if (RateLimiter::tooManyAttempts($rateKey, 5)) {
                $retryAfter = RateLimiter::availableIn($rateKey);

                return response()->json([
                    'message' => "Too many Telegram verification requests for this phone. Try again in {$retryAfter} seconds.",
                ], 429);
            }
            RateLimiter::hit($rateKey, 300);
        } else {
            $guestIpHash = hash('sha256', (string) $request->ip());
            $guestRateKey = "telegram_start:guest:{$phone}:{$guestIpHash}";
            $globalPhoneKey = "telegram_start:global:{$phone}";

            if (RateLimiter::tooManyAttempts($guestRateKey, 5) || RateLimiter::tooManyAttempts($globalPhoneKey, 20)) {
                $retryAfter = max(RateLimiter::availableIn($guestRateKey), RateLimiter::availableIn($globalPhoneKey));

                return response()->json([
                    'message' => "Too many Telegram verification requests for this phone. Try again in {$retryAfter} seconds.",
                ], 429);
            }
            RateLimiter::hit($guestRateKey, 300);
            RateLimiter::hit($globalPhoneKey, 300);
        }

        if (! $telegram->isConfigured()) {
            return response()->json([
                'message' => 'Telegram phone verification is not configured on this server.',
            ], 503);
        }

        $session = $telegram->startSession($phone);

        return response()->json($session, 200);
    }

    public function status(Request $request, TelegramVerificationService $telegram): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'regex:/^[A-Za-z0-9_-]{16,64}$/'],
        ]);

        return response()->json($telegram->getSessionStatus($validated['token']), 200);
    }

    public function webhook(Request $request, TelegramVerificationService $telegram): JsonResponse
    {
        $expectedSecret = (string) config('services.telegram.webhook_secret', '');

        if ($expectedSecret === '' && app()->isProduction()) {
            return response()->json(['message' => 'Webhook secret not configured.'], 503);
        }

        if ($expectedSecret !== '') {
            $providedSecret = (string) $request->header('X-Telegram-Bot-Api-Secret-Token', '');
            if (! hash_equals($expectedSecret, $providedSecret)) {
                return response()->json(['message' => 'Invalid Telegram webhook secret.'], 403);
            }
        }

        $telegram->handleUpdate($request->all());

        return response()->json(['ok' => true], 200);
    }
}
