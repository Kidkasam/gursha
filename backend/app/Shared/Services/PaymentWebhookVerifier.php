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
        $timestamp = $request->header('X-Chapa-Signature-Timestamp')
            ?? $request->header('X-Webhook-Timestamp')
            ?? $request->input('timestamp')
            ?? $request->input('created_at');

        if ($timestamp === null || $timestamp === '') {
            return ! app()->isProduction();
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

        if ($gateway === 'chapa') {
            $secret = (string) config('services.chapa.webhook_secret', '');
            if ($secret === '') {
                return app()->environment('local', 'testing');
            }

            $signature = $request->header('x-chapa-signature') ?? $request->header('chapa-signature');
            if (empty($signature)) {
                return false;
            }

            $expected = hash_hmac('sha256', (string) $request->getContent(), $secret);

            return hash_equals($expected, (string) $signature);
        }

        if ($gateway === 'santimpay') {
            $secret = (string) (config('services.santimpay.token') ?? config('services.santimpay.private_key') ?? '');
            if ($secret === '') {
                return app()->environment('local', 'testing');
            }

            $signature = $request->header('signed-token') ?? $request->header('x-santimpay-signature');
            if (empty($signature)) {
                return false;
            }

            $expected = hash_hmac('sha256', (string) $request->getContent(), $secret);

            return hash_equals($expected, (string) $signature);
        }

        return false;
    }
}
