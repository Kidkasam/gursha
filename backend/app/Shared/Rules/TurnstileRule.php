<?php

declare(strict_types=1);

namespace App\Shared\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Translation\PotentiallyTranslatedString;

class TurnstileRule implements ValidationRule
{
    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        // 1. Bypass during unit tests or when explicitly disabled via environment
        if (app()->runningUnitTests() || ! config('services.cloudflare.turnstile_enabled', true)) {
            return;
        }

        // 2. Verify token is provided
        if (empty($value) || ! is_string($value)) {
            $fail('Please complete the Cloudflare security verification.');

            return;
        }

        // 3. Verify against Cloudflare Turnstile API
        $secret = (string) config('services.cloudflare.turnstile_secret_key', '');

        if (app()->isProduction() && ($secret === '' || $secret === '1x0000000000000000000000000000000AA')) {
            Log::critical('Cloudflare Turnstile is misconfigured with missing or dummy secret key in production.');
            $fail('Security verification is unavailable on this server.');

            return;
        }

        // Always pass in local development if using Cloudflare's dummy test secret
        if (app()->isLocal() && $secret === '1x0000000000000000000000000000000AA') {
            return;
        }

        try {
            $options = [
                'force_ip_resolve' => 'v4',
                'connect_timeout' => 5,
            ];
            if (defined('CURLOPT_IPRESOLVE') && defined('CURL_IPRESOLVE_V4')) {
                $options['curl'] = [CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4];
            }

            $response = Http::asForm()
                ->timeout(8)
                ->withOptions($options)
                ->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                    'secret' => $secret,
                    'response' => $value,
                    'remoteip' => request()->ip(),
                ]);

            if (! $response->successful() || ! $response->json('success')) {
                Log::warning('Cloudflare Turnstile verification failed', [
                    'ip' => request()->ip(),
                    'errors' => $response->json('error-codes', []),
                ]);

                if (app()->isLocal()) {
                    return; // Don't block local developers on domain/IP mismatch
                }

                $fail('Cloudflare security verification failed. Please check the box again.');
            }
        } catch (\Throwable $e) {
            Log::error('Turnstile verification network error', ['error' => $e->getMessage()]);
            if (app()->isLocal()) {
                return; // Gracefully bypass network timeouts in local development
            }
            $fail('Unable to verify security challenge due to a network error. Please try again.');
        }
    }
}
