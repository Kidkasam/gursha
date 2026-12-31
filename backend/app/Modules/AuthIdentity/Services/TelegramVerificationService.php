<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Services;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Support\PhoneNumberNormalizer;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use RuntimeException;
use Throwable;

/**
 * Coordinates free Ethiopian phone verification via @gursha_verify_bot using
 * Telegram's native Share Contact capability with strict anti-spoofing guards.
 */
class TelegramVerificationService
{
    private const SESSION_TTL_SECONDS = 300;

    private const SESSION_CACHE_PREFIX = 'tg_verify_session:';

    private const CHAT_CACHE_PREFIX = 'tg_chat_session:';

    public function isConfigured(): bool
    {
        return ! empty(config('services.telegram.bot_token'))
            && ! empty(config('services.telegram.bot_username'));
    }

    /**
     * Create a single-use verification session tied to a normalized Ethiopian phone number.
     *
     * @return array{token: string, deep_link: string, bot_username: string, expires_in_seconds: int}
     */
    public function startSession(string $rawPhone): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('Telegram verification bot is not configured.');
        }

        $phone = PhoneNumberNormalizer::toLocal($rawPhone);
        if (! PhoneNumberNormalizer::isValidEthiopianLocal($phone)) {
            throw new RuntimeException('Valid Ethiopian phone number is required.');
        }

        $token = bin2hex(random_bytes(16));
        $botUsername = ltrim((string) config('services.telegram.bot_username'), '@');

        Cache::put(
            self::SESSION_CACHE_PREFIX . $token,
            [
                'phone' => $phone,
                'status' => 'pending',
                'error' => null,
                'telegram_user_id' => null,
                'created_at' => now()->toIso8601String(),
            ],
            now()->addSeconds(self::SESSION_TTL_SECONDS)
        );

        return [
            'token' => $token,
            'deep_link' => "https://t.me/{$botUsername}?start={$token}",
            'bot_username' => $botUsername,
            'expires_in_seconds' => self::SESSION_TTL_SECONDS,
        ];
    }

    /**
     * Read current state of a pending Telegram verification session.
     *
     * @return array{status: string, message: ?string, phone_verified: bool}
     */
    public function getSessionStatus(string $token): array
    {
        $session = Cache::get(self::SESSION_CACHE_PREFIX . $token);

        if (! is_array($session)) {
            return [
                'status' => 'expired',
                'message' => 'Verification link expired. Please start again.',
                'phone_verified' => false,
            ];
        }

        return [
            'status' => (string) ($session['status'] ?? 'pending'),
            'message' => $session['error'] ?? null,
            'phone_verified' => ($session['status'] ?? null) === 'verified',
        ];
    }

    /**
     * Process a single incoming Telegram Bot API update (from webhook or local polling).
     */
    public function handleUpdate(array $update): void
    {
        $message = $update['message'] ?? null;
        if (! is_array($message)) {
            return;
        }

        $chatId = $message['chat']['id'] ?? null;
        $fromId = $message['from']['id'] ?? null;

        if (! $chatId || ! $fromId) {
            return;
        }

        if (isset($message['contact']) && is_array($message['contact'])) {
            $this->handleSharedContact((string) $chatId, (int) $fromId, $message['contact']);

            return;
        }

        $text = trim((string) ($message['text'] ?? ''));
        if (str_starts_with($text, '/start')) {
            $parts = preg_split('/\s+/', $text, 2);
            $startToken = trim((string) ($parts[1] ?? ''));
            $this->handleStartCommand((string) $chatId, $startToken);
        }
    }

    private function handleStartCommand(string $chatId, string $startToken): void
    {
        if ($startToken === '' || preg_match('/^[A-Za-z0-9_-]{16,64}$/', $startToken) !== 1) {
            $this->sendMessage(
                $chatId,
                "Please open this bot using the 'Verify Free on Telegram' button inside Gursha so we can match your account."
            );

            return;
        }

        $session = Cache::get(self::SESSION_CACHE_PREFIX . $startToken);
        if (! is_array($session)) {
            $this->sendMessage(
                $chatId,
                'This verification link expired or is invalid. Return to Gursha and tap Verify Free on Telegram again.'
            );

            return;
        }

        if (($session['status'] ?? '') === 'verified') {
            $this->sendMessage(
                $chatId,
                "✅ Your phone ({$session['phone']}) is already verified on Gursha. You can return to your browser.",
                ['remove_keyboard' => true]
            );

            return;
        }

        Cache::put(
            self::CHAT_CACHE_PREFIX . $chatId,
            $startToken,
            now()->addSeconds(self::SESSION_TTL_SECONDS)
        );

        $this->sendMessage(
            $chatId,
            "Welcome to Gursha! Tap the button below to verify your phone number ({$session['phone']}).\n\n"
            . 'ወደ ጉርሻ እንኳን በደህና መጡ! ስልክ ቁጥርዎን ለማረጋገጥ ከታች ያለውን ቁልፍ ይጫኑ።',
            [
                'keyboard' => [[
                    [
                        'text' => 'Share My Phone Number / ስልኬን አጋራ',
                        'request_contact' => true,
                    ],
                ]],
                'resize_keyboard' => true,
                'one_time_keyboard' => true,
            ]
        );
    }

    private function handleSharedContact(string $chatId, int $fromId, array $contact): void
    {
        $token = Cache::get(self::CHAT_CACHE_PREFIX . $chatId);
        if (! is_string($token) || $token === '') {
            $this->sendMessage(
                $chatId,
                'Your verification session expired. Please return to Gursha and click Verify Free on Telegram again.',
                ['remove_keyboard' => true]
            );

            return;
        }

        $session = Cache::get(self::SESSION_CACHE_PREFIX . $token);
        if (! is_array($session)) {
            Cache::forget(self::CHAT_CACHE_PREFIX . $chatId);
            $this->sendMessage(
                $chatId,
                'This verification session expired. Return to Gursha and request a new link.',
                ['remove_keyboard' => true]
            );

            return;
        }

        // Guard 1: Prevent forwarding someone else's contact card to hijack their phone number.
        $contactUserId = isset($contact['user_id']) ? (int) $contact['user_id'] : 0;
        if ($contactUserId <= 0 || $contactUserId !== $fromId) {
            $this->failSessionAndNotify(
                $token,
                $chatId,
                $session,
                'Contact verification failed: please tap the Share My Phone Number button directly instead of forwarding another contact.'
            );

            return;
        }

        // Guard 2: Enforce Ethiopian telecom numbers (+2519... or +2517...) to block foreign VoIP burners.
        $contactPhone = PhoneNumberNormalizer::toLocal((string) ($contact['phone_number'] ?? ''));
        if (! PhoneNumberNormalizer::isValidEthiopianLocal($contactPhone)) {
            $this->failSessionAndNotify(
                $token,
                $chatId,
                $session,
                'Only Ethiopian (+251) mobile numbers are supported on Gursha.'
            );

            return;
        }

        // Guard 3: Shared SIM must match the exact phone number registered on Gursha.
        if ($contactPhone !== ($session['phone'] ?? '')) {
            $this->failSessionAndNotify(
                $token,
                $chatId,
                $session,
                "Number mismatch: Telegram shared {$contactPhone}, but Gursha expects {$session['phone']}."
            );

            return;
        }

        $intlPhone = PhoneNumberNormalizer::toInternational($contactPhone);
        $phoneVariants = array_values(array_unique(array_filter([$contactPhone, $intlPhone])));

        // Guard 4: Strict 1-to-1 binding — one Telegram account can only verify one Gursha account.
        $duplicateAccount = User::where('telegram_user_id', $contactUserId)
            ->whereNotIn('phone', $phoneVariants)
            ->exists();

        if ($duplicateAccount) {
            $this->failSessionAndNotify(
                $token,
                $chatId,
                $session,
                'This Telegram account is already linked to another Gursha account.'
            );

            return;
        }

        $user = User::whereIn('phone', $phoneVariants)->first();
        if (! $user) {
            $this->failSessionAndNotify(
                $token,
                $chatId,
                $session,
                'No matching Gursha registration found for this phone number.'
            );

            return;
        }

        try {
            $user->forceFill([
                'phone_verified_at' => $user->phone_verified_at ?? now(),
                'telegram_user_id' => $contactUserId,
            ])->save();
        } catch (QueryException $e) {
            $sqlState = (string) ($e->errorInfo[0] ?? $e->getCode());
            if (in_array($sqlState, ['23000', '23505'], true)) {
                $this->failSessionAndNotify(
                    $token,
                    $chatId,
                    $session,
                    'This Telegram account is already linked to another Gursha account.'
                );

                return;
            }

            throw $e;
        }

        Cache::forget("otp_{$contactPhone}");
        Cache::forget("otp_hash_{$contactPhone}");
        RateLimiter::clear("otp_attempts_{$contactPhone}");
        RateLimiter::clear("otp_total_failures_{$contactPhone}");
        Cache::forget(self::CHAT_CACHE_PREFIX . $chatId);

        $session['status'] = 'verified';
        $session['error'] = null;
        $session['telegram_user_id'] = $contactUserId;
        Cache::put(
            self::SESSION_CACHE_PREFIX . $token,
            $session,
            now()->addSeconds(self::SESSION_TTL_SECONDS)
        );

        $this->sendMessage(
            $chatId,
            "✅ Verified! Phone {$contactPhone} is confirmed on Gursha. You can return to your browser now.\n\n"
            . "✅ ተረጋግጧል! ስልክ ቁጥርዎ ({$contactPhone}) በጉርሻ ላይ ተረጋግጧል። አሁን ወደ ብራውዘርዎ ይመለሱ።",
            ['remove_keyboard' => true]
        );
    }

    private function failSessionAndNotify(string $token, string $chatId, array $session, string $reason): void
    {
        $session['status'] = 'error';
        $session['error'] = $reason;

        Cache::put(
            self::SESSION_CACHE_PREFIX . $token,
            $session,
            now()->addSeconds(self::SESSION_TTL_SECONDS)
        );

        $this->sendMessage($chatId, "❌ {$reason}", ['remove_keyboard' => true]);
    }

    public function sendMessage(string $chatId, string $text, array $replyMarkup = []): bool
    {
        $token = config('services.telegram.bot_token');
        if (empty($token)) {
            return false;
        }

        $payload = [
            'chat_id' => $chatId,
            'text' => $text,
        ];

        if ($replyMarkup !== []) {
            $payload['reply_markup'] = $replyMarkup;
        }

        try {
            $response = $this->telegramHttp(20, retries: 2)
                ->post("https://api.telegram.org/bot{$token}/sendMessage", $payload);

            if (! $response->successful()) {
                Log::warning("Telegram sendMessage failed: HTTP {$response->status()}");

                return false;
            }

            return true;
        } catch (Throwable $e) {
            Log::warning('Telegram sendMessage exception: ' . self::redactToken($e->getMessage(), (string) $token));

            return false;
        }
    }

    /**
     * Long-poll updates directly from Telegram for local localhost testing without webhooks.
     *
     * @return array<int, array<string, mixed>>
     */
    public function pollUpdatesOnce(int $offset = 0, int $timeout = 3): array
    {
        $token = config('services.telegram.bot_token');
        if (empty($token)) {
            throw new RuntimeException('TELEGRAM_BOT_TOKEN is not configured.');
        }

        $response = $this->telegramHttp(max(20, $timeout + 15))
            ->get("https://api.telegram.org/bot{$token}/getUpdates", [
                'offset' => $offset,
                'timeout' => $timeout,
                'allowed_updates' => json_encode(['message']),
            ]);

        if (! $response->successful()) {
            $description = self::redactToken((string) ($response->json('description') ?? ''), (string) $token);
            $suffix = $description !== '' ? ": {$description}" : '';
            throw new RuntimeException("Telegram getUpdates failed (HTTP {$response->status()}){$suffix}");
        }

        $data = $response->json();

        return is_array($data['result'] ?? null) ? $data['result'] : [];
    }

    public function setWebhook(string $url): array
    {
        $token = config('services.telegram.bot_token');
        if (empty($token)) {
            throw new RuntimeException('TELEGRAM_BOT_TOKEN is not configured.');
        }

        $payload = [
            'url' => $url,
            'allowed_updates' => ['message'],
        ];

        $secret = config('services.telegram.webhook_secret');
        if (! empty($secret)) {
            $payload['secret_token'] = $secret;
        }

        $response = $this->telegramHttp(10)
            ->post("https://api.telegram.org/bot{$token}/setWebhook", $payload);

        return (array) $response->json();
    }

    public function deleteWebhook(bool $dropPending = false): array
    {
        $token = config('services.telegram.bot_token');
        if (empty($token)) {
            throw new RuntimeException('TELEGRAM_BOT_TOKEN is not configured.');
        }

        $response = $this->telegramHttp(10)
            ->post("https://api.telegram.org/bot{$token}/deleteWebhook", [
                'drop_pending_updates' => $dropPending,
            ]);

        return (array) $response->json();
    }

    private function telegramHttp(int $timeout = 20, int $retries = 0)
    {
        $options = [
            'force_ip_resolve' => 'v4',
            'connect_timeout' => 15,
        ];

        // Force IPv4 while giving slower regional TLS handshakes (~4-6s) room to complete cleanly.
        if (defined('CURLOPT_IPRESOLVE') && defined('CURL_IPRESOLVE_V4')) {
            $options['curl'] = [
                CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,
                CURLOPT_CONNECTTIMEOUT => 15,
            ];
        }

        $client = Http::timeout($timeout)->withOptions($options);

        if ($retries > 0) {
            $client = $client->retry($retries, 400);
        }

        return $client;
    }

    /**
     * Strip Telegram bot tokens from URLs and exception messages before logging or printing.
     */
    public static function redactToken(string $text, ?string $token = null): string
    {
        $sanitized = preg_replace('/bot\d+:[A-Za-z0-9_-]+/i', 'bot[REDACTED]', $text) ?? $text;
        $sanitized = preg_replace('/\/bot[^\/\s?]+/i', '/bot[REDACTED]', $sanitized) ?? $sanitized;

        $configured = trim((string) ($token ?? config('services.telegram.bot_token', '')));
        if ($configured !== '') {
            $sanitized = str_replace($configured, '[REDACTED]', $sanitized);
        }

        return $sanitized;
    }
}
