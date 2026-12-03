<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Services\TelegramVerificationService;
use App\Modules\AuthIdentity\Support\PhoneNumberNormalizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TelegramAuthController extends Controller
{
    public function start(Request $request, TelegramVerificationService $telegram): JsonResponse
    {
        $phone = PhoneNumberNormalizer::toLocal($request->input('phone'));
        $request->merge(['phone' => $phone]);

        $request->validate([
            'phone' => ['required', 'string', 'regex:/^0[79]\d{8}$/'],
        ]);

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
