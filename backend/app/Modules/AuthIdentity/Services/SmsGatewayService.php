<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class SmsGatewayService
{
    /**
     * Send an SMS text message to an Ethiopian phone number.
     *
     * @param string $phone Recipient phone in format +251... or 09...
     * @param string $message Text content
     * @return bool Whether the message was successfully dispatched
     */
    public function send(string $phone, string $message): bool
    {
        $driver = config('services.sms.driver', 'afromessage');
        $token  = config('services.sms.afromessage_token');

        // Normalize phone to international format for SMS delivery: +2519...
        $intPhone = $this->toInternational($phone);

        // In local/testing environment or if token is empty, fallback to local logging
        if (app()->environment('local', 'testing') || empty($token) || $driver === 'log') {
            Log::info("DEV SMS DISPATCH [{$intPhone}]: {$message}");
            return true;
        }

        try {
            $senderId = config('services.sms.afromessage_sender_id', 'Gursha');

            $response = Http::timeout(10)
                ->withHeaders([
                    'Authorization' => "Bearer {$token}",
                    'Content-Type'  => 'application/json',
                ])
                ->post('https://api.afromessage.com/api/send', [
                    'to'       => $intPhone,
                    'message'  => $message,
                    'sender'   => $senderId,
                ]);

            if ($response->successful()) {
                Log::info("SMS delivered successfully to [{$intPhone}]. Gateway ID: " . ($response->json('data.id') ?? 'OK'));
                return true;
            }

            Log::error("SMS Gateway Error to [{$intPhone}]: HTTP {$response->status()} - {$response->body()}");
            return false;
        } catch (Throwable $e) {
            Log::error("SMS Gateway Exception to [{$intPhone}]: " . $e->getMessage());
            return false;
        }
    }

    private function toInternational(string $phone): string
    {
        $clean = preg_replace('/[\s\-\(\)]+/', '', trim($phone));
        if (str_starts_with($clean, '0')) {
            return '+251' . substr($clean, 1);
        }
        if (str_starts_with($clean, '251')) {
            return '+' . $clean;
        }
        if (! str_starts_with($clean, '+')) {
            return '+251' . $clean;
        }
        return $clean;
    }
}
