<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Services\TelegramVerificationService;
use App\Shared\Enums\UserRole;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TelegramVerificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();

        config()->set('services.telegram.bot_username', 'gursha_verify_bot');
        config()->set('services.telegram.bot_token', 'test-bot-token');
        config()->set('services.telegram.webhook_secret', 'test-webhook-secret');

        Http::fake([
            'https://api.telegram.org/*' => Http::response(['ok' => true, 'result' => ['message_id' => 1]], 200),
        ]);
    }

    public function test_webhook_rejects_invalid_secret_header(): void
    {
        $this->postJson('/api/auth/telegram/webhook', [
            'update_id' => 1,
        ], [
            'X-Telegram-Bot-Api-Secret-Token' => 'wrong-secret',
        ])->assertStatus(403);
    }

    public function test_valid_telegram_contact_verifies_user_and_binds_telegram_id(): void
    {
        $user = User::forceCreate([
            'name' => 'Abebe Kebede',
            'phone' => '0911223344',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => null,
        ]);

        $startResponse = $this->postJson('/api/auth/telegram/start', [
            'phone' => '+251911223344',
        ])->assertStatus(200);

        $token = $startResponse->json('token');
        $this->assertStringStartsWith("https://t.me/gursha_verify_bot?start={$token}", $startResponse->json('deep_link'));

        $this->postJson('/api/auth/telegram/webhook', [
            'update_id' => 101,
            'message' => [
                'chat' => ['id' => 555001],
                'from' => ['id' => 777001],
                'text' => "/start {$token}",
            ],
        ], [
            'X-Telegram-Bot-Api-Secret-Token' => 'test-webhook-secret',
        ])->assertStatus(200);

        Http::assertSent(function ($request) {
            return str_contains($request->url(), '/sendMessage')
                && ($request['reply_markup']['keyboard'][0][0]['request_contact'] ?? false) === true;
        });

        $this->postJson('/api/auth/telegram/webhook', [
            'update_id' => 102,
            'message' => [
                'chat' => ['id' => 555001],
                'from' => ['id' => 777001],
                'contact' => [
                    'phone_number' => '+251911223344',
                    'user_id' => 777001,
                ],
            ],
        ], [
            'X-Telegram-Bot-Api-Secret-Token' => 'test-webhook-secret',
        ])->assertStatus(200);

        $user->refresh();
        $this->assertNotNull($user->phone_verified_at);
        $this->assertSame(777001, $user->telegram_user_id);

        $this->getJson("/api/auth/telegram/status?token={$token}")
            ->assertStatus(200)
            ->assertJson([
                'status' => 'verified',
                'phone_verified' => true,
            ]);
    }

    public function test_spoofed_forwarded_contact_is_rejected(): void
    {
        $user = User::forceCreate([
            'name' => 'Test Viewer',
            'phone' => '0911223344',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => null,
        ]);

        $token = $this->postJson('/api/auth/telegram/start', [
            'phone' => '0911223344',
        ])->json('token');

        $headers = ['X-Telegram-Bot-Api-Secret-Token' => 'test-webhook-secret'];

        $this->postJson('/api/auth/telegram/webhook', [
            'message' => [
                'chat' => ['id' => 555002],
                'from' => ['id' => 777002],
                'text' => "/start {$token}",
            ],
        ], $headers)->assertStatus(200);

        $this->postJson('/api/auth/telegram/webhook', [
            'message' => [
                'chat' => ['id' => 555002],
                'from' => ['id' => 777002],
                'contact' => [
                    'phone_number' => '+251911223344',
                    'user_id' => 999999,
                ],
            ],
        ], $headers)->assertStatus(200);

        $user->refresh();
        $this->assertNull($user->phone_verified_at);
        $this->assertNull($user->telegram_user_id);

        $this->getJson("/api/auth/telegram/status?token={$token}")
            ->assertStatus(200)
            ->assertJson([
                'status' => 'error',
                'phone_verified' => false,
            ]);
    }

    public function test_duplicate_telegram_account_cannot_verify_second_user(): void
    {
        User::forceCreate([
            'name' => 'Existing User',
            'phone' => '0911000001',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
            'telegram_user_id' => 888001,
        ]);

        $secondUser = User::forceCreate([
            'name' => 'Second User',
            'phone' => '0911000002',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => null,
        ]);

        $token = $this->postJson('/api/auth/telegram/start', [
            'phone' => '0911000002',
        ])->json('token');

        $headers = ['X-Telegram-Bot-Api-Secret-Token' => 'test-webhook-secret'];

        $this->postJson('/api/auth/telegram/webhook', [
            'message' => [
                'chat' => ['id' => 555003],
                'from' => ['id' => 888001],
                'text' => "/start {$token}",
            ],
        ], $headers)->assertStatus(200);

        $this->postJson('/api/auth/telegram/webhook', [
            'message' => [
                'chat' => ['id' => 555003],
                'from' => ['id' => 888001],
                'contact' => [
                    'phone_number' => '+251911000002',
                    'user_id' => 888001,
                ],
            ],
        ], $headers)->assertStatus(200);

        $secondUser->refresh();
        $this->assertNull($secondUser->phone_verified_at);
        $this->assertNull($secondUser->telegram_user_id);

        $this->getJson("/api/auth/telegram/status?token={$token}")
            ->assertStatus(200)
            ->assertJson([
                'status' => 'error',
                'phone_verified' => false,
            ]);
    }

    public function test_authenticated_caller_cannot_start_telegram_for_other_phone_and_verifies_e164_user(): void
    {
        $viewerA = User::forceCreate([
            'name' => 'E164 Viewer',
            'phone' => '+251911334455',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => null,
        ]);

        Sanctum::actingAs($viewerA);

        // Authenticated user cannot initiate Telegram verification for someone else's phone
        $this->postJson('/api/auth/telegram/start', [
            'phone' => '0911999999',
        ])->assertStatus(403);

        // Starting for their own normalized phone works and verifies +251-formatted DB user via webhook
        $token = $this->postJson('/api/auth/telegram/start', [
            'phone' => '0911334455',
        ])->assertOk()->json('token');

        $headers = ['X-Telegram-Bot-Api-Secret-Token' => 'test-webhook-secret'];
        $this->postJson('/api/auth/telegram/webhook', [
            'message' => [
                'chat' => ['id' => 666001],
                'from' => ['id' => 999001],
                'text' => "/start {$token}",
            ],
        ], $headers)->assertOk();

        $this->postJson('/api/auth/telegram/webhook', [
            'message' => [
                'chat' => ['id' => 666001],
                'from' => ['id' => 999001],
                'contact' => [
                    'phone_number' => '+251911334455',
                    'user_id' => 999001,
                ],
            ],
        ], $headers)->assertOk();

        $viewerA->refresh();
        $this->assertNotNull($viewerA->phone_verified_at);
        $this->assertSame(999001, $viewerA->telegram_user_id);
    }

    public function test_telegram_token_is_redacted_and_guest_throttle_does_not_lock_owner(): void
    {
        $raw = 'cURL error 28 for https://api.telegram.org/bot123456789:ABCdef_GhI-jKl/getUpdates?offset=0';
        $redacted = TelegramVerificationService::redactToken($raw, '123456789:ABCdef_GhI-jKl');
        $this->assertStringNotContainsString('123456789:ABCdef_GhI-jKl', $redacted);
        $this->assertStringContainsString('bot[REDACTED]', $redacted);
        $this->assertSame('Both users failed verification', TelegramVerificationService::redactToken('Both users failed verification', '123456789:ABCdef_GhI-jKl'));

        $owner = User::forceCreate([
            'name' => 'Owner Viewer',
            'phone' => '0911445566',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => null,
        ]);

        // Guest IP spams 5 requests and gets throttled at 429 on 6th attempt
        for ($i = 0; $i < 5; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.10'])
                ->postJson('/api/auth/telegram/start', ['phone' => '0911445566'])
                ->assertOk();
        }
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.10'])
            ->postJson('/api/auth/telegram/start', ['phone' => '0911445566'])
            ->assertStatus(429);

        // Authenticated owner is unaffected by the guest IP's rate-limit bucket
        Sanctum::actingAs($owner);
        $this->postJson('/api/auth/telegram/start', ['phone' => '0911445566'])
            ->assertOk()
            ->assertJsonStructure(['token', 'deep_link']);
    }

    public function test_telegram_duplicate_unique_constraint_race_fails_gracefully(): void
    {
        User::forceCreate([
            'name' => 'Race Viewer',
            'phone' => '0911778899',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => null,
        ]);

        $token = $this->postJson('/api/auth/telegram/start', [
            'phone' => '0911778899',
        ])->assertOk()->json('token');

        $headers = ['X-Telegram-Bot-Api-Secret-Token' => 'test-webhook-secret'];
        $this->postJson('/api/auth/telegram/webhook', [
            'message' => [
                'chat' => ['id' => 777010],
                'from' => ['id' => 999010],
                'text' => "/start {$token}",
            ],
        ], $headers)->assertOk();

        $pdoException = new \PDOException('UNIQUE constraint failed: users.telegram_user_id');
        $pdoException->errorInfo = ['23505', 7, 'unique violation'];
        $duplicateException = new QueryException(
            'sqlite',
            'update users set telegram_user_id = ?',
            [999010],
            $pdoException
        );

        User::saving(static function () use ($duplicateException): void {
            throw $duplicateException;
        });

        try {
            $this->postJson('/api/auth/telegram/webhook', [
                'message' => [
                    'chat' => ['id' => 777010],
                    'from' => ['id' => 999010],
                    'contact' => [
                        'phone_number' => '+251911778899',
                        'user_id' => 999010,
                    ],
                ],
            ], $headers)->assertOk();
        } finally {
            User::flushEventListeners();
        }

        $this->getJson("/api/auth/telegram/status?token={$token}")
            ->assertOk()
            ->assertJson([
                'status' => 'error',
                'phone_verified' => false,
            ]);
    }
}
