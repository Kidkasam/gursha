<?php

declare(strict_types=1);

namespace App\Shared\Services;

use Illuminate\Http\Request;

class PaymentWebhookVerifier
{
    public const ALLOWED_GATEWAYS = ['chapa', 'santimpay'];

    public function isAllowedGateway(string $gateway): bool
    {
        return in_array($gateway, self::ALLOWED_GATEWAYS, true);
    }

    public function validateSourceIp(Request $request): bool
    {
        if (app()->environment('local', 'testing')) {
            return true;
        }

        $allowedIps = config('services.webhooks.allowed_ips', []);
        if (empty($allowedIps)) {
            return false;
        }

        return in_array($request->ip(), $allowedIps, true);
    }

    public function validateReplayWindow(Request $request): bool
    {
        // Prefer timestamps inside the HMAC-signed JSON body so attackers cannot override
        // a stale captured webhook by injecting a fresh unsigned HTTP header.
        $signedBodyCandidates = [
            $request->input('timestamp'),
            $request->input('created_at'),
            $request->input('createdAt'),
            $request->input('data.timestamp'),
            $request->input('data.created_at'),
            $request->input('data.createdAt'),
        ];

        $headerFallbackCandidates = [
            $request->header('X-Chapa-Signature-Timestamp'),
            $request->header('X-Webhook-Timestamp'),
        ];

        $timestamp = null;
        foreach ($signedBodyCandidates as $candidate) {
            if ($candidate !== null && trim((string) $candidate) !== '') {
                $timestamp = $candidate;
                break;
            }
        }

        // Only fall back to headers when no body timestamp is present (some providers omit it from the body).
        if ($timestamp === null) {
            foreach ($headerFallbackCandidates as $candidate) {
                if ($candidate !== null && trim((string) $candidate) !== '') {
                    $timestamp = $candidate;
                    break;
                }
            }
        }

        if ($timestamp === null) {
            return app()->environment('local', 'testing');
        }

        $unixTime = is_numeric($timestamp) ? (int) $timestamp : strtotime((string) $timestamp);
        if (! $unixTime || $unixTime <= 0) {
            return false;
        }

        $window = (int) config('services.webhooks.replay_window_seconds', 300);

        return abs(now()->timestamp - $unixTime) <= $window;
    }

    public function validateSignature(string $gateway, Request $request): bool
    {
        if (! $this->isAllowedGateway($gateway)) {
            return false;
        }

        [$secret, $signature] = match ($gateway) {
            'chapa' => [
                trim((string) config('services.chapa.webhook_secret', '')),
                $request->header('x-chapa-signature') ?? $request->header('chapa-signature'),
            ],
            'santimpay' => [
                trim((string) config('services.santimpay.token', '')) ?: trim((string) config('services.santimpay.private_key', '')),
                $request->header('signed-token') ?? $request->header('x-santimpay-signature'),
            ],
            default => ['', null],
        };

        if ($secret === '') {
            return app()->environment('local', 'testing')
                && (bool) config('services.webhooks.allow_unsigned_local', false);
        }

        if (empty($signature)) {
            return false;
        }

        $expected = hash_hmac('sha256', (string) $request->getContent(), $secret);

        return hash_equals($expected, (string) $signature);
    }
}
