<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Http\Middleware\EnsureSessionMatchesPassword;
use App\Modules\AuthIdentity\Actions\SendPhoneOtpAction;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Notifications\ResetPasswordNotification;
use App\Shared\Enums\UserRole;
use App\Shared\Models\AuditLog;
use App\Shared\Models\SupportTicket;
use App\Shared\Rules\TurnstileRule;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Mail\Transport\ResendTransport;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\Mime\MessageConverter;
use Tests\TestCase;

class PasswordRecoveryAndSupportTest extends TestCase
{
    use RefreshDatabase;

    private User $viewer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->viewer = User::forceCreate([
            'name' => 'Dawit Mekonnen',
            'phone' => '+251911223344',
            'email' => 'dawit@example.com',
            'password' => 'oldpassword123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
    }

    public function test_forgot_and_reset_password_via_email_updates_password_and_revokes_tokens(): void
    {
        Notification::fake();

        $existingToken = $this->viewer->createToken('old-device')->plainTextToken;
        $this->assertNotEmpty($existingToken);

        // Unknown emails must still return 200 (enumeration-safe) without sending notifications
        $this->postJson('/api/auth/forgot-password', [
            'email' => 'nobody@example.com',
        ])->assertOk()
            ->assertJsonMissing(['dev_reset_url' => 'anything']);

        Notification::assertNothingSent();

        // Known user email triggers branded reset email containing frontend /reset-password link
        $this->postJson('/api/auth/forgot-password', [
            'email' => 'DAWIT@EXAMPLE.COM',
        ])->assertOk();

        $capturedToken = null;

        Notification::assertSentTo(
            $this->viewer,
            ResetPasswordNotification::class,
            function (ResetPasswordNotification $notification) use (&$capturedToken): bool {
                $capturedToken = $notification->token;

                return str_contains($notification->resetUrl, '/reset-password?token=')
                    && str_contains($notification->resetUrl, 'email=dawit%40example.com');
            }
        );

        $this->assertNotNull($capturedToken);

        // Reject invalid reset token
        $this->postJson('/api/auth/reset-password', [
            'token' => 'wrong-token-value',
            'email' => 'dawit@example.com',
            'password' => 'newpassword999',
            'password_confirmation' => 'newpassword999',
        ])->assertStatus(422);

        // Valid token resets password, revokes prior Sanctum tokens, and logs immutable audit event
        $this->postJson('/api/auth/reset-password', [
            'token' => $capturedToken,
            'email' => 'dawit@example.com',
            'password' => 'newpassword999',
            'password_confirmation' => 'newpassword999',
        ])->assertOk();

        $this->viewer->refresh();
        $this->assertTrue(Hash::check('newpassword999', $this->viewer->password));
        $this->assertSame(0, $this->viewer->tokens()->count());

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'PASSWORD_RESET_COMPLETED',
            'target_type' => User::class,
            'target_id' => (string) $this->viewer->id,
        ]);

        // Reusing already consumed token must fail
        $this->postJson('/api/auth/reset-password', [
            'token' => $capturedToken,
            'email' => 'dawit@example.com',
            'password' => 'anotherpass888',
            'password_confirmation' => 'anotherpass888',
        ])->assertStatus(422);
    }

    public function test_authenticated_user_can_change_password_and_update_recovery_email(): void
    {
        Sanctum::actingAs($this->viewer);

        // Wrong current password rejected
        $this->postJson('/api/auth/change-password', [
            'current_password' => 'wrong-current',
            'password' => 'brandnewpass123',
            'password_confirmation' => 'brandnewpass123',
        ])->assertStatus(422);

        // Valid password change succeeds
        $this->postJson('/api/auth/change-password', [
            'current_password' => 'oldpassword123',
            'password' => 'brandnewpass123',
            'password_confirmation' => 'brandnewpass123',
        ])->assertOk();

        $this->viewer->refresh();
        $this->assertTrue(Hash::check('brandnewpass123', $this->viewer->password));

        // Update recovery email cleanly through demographics profile endpoint
        $this->putJson('/api/auth/demographics', [
            'email' => 'dawit.updated@gursha.et',
        ])->assertOk()
            ->assertJsonPath('data.email', 'dawit.updated@gursha.et');

        $this->assertNotNull(
            AuditLog::where('action', 'PASSWORD_CHANGED')->where('user_id', $this->viewer->id)->first()
        );
    }

    public function test_support_contact_persists_real_ticket_and_validates_payload(): void
    {
        $this->postJson('/api/support/contact', [
            'topic' => 'invalid-topic',
            'name' => '',
            'contact' => '',
            'message' => 'hi',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['topic', 'name', 'contact', 'message']);

        $res = $this->postJson('/api/support/contact', [
            'topic' => 'payout',
            'name' => 'Hanna Tesfaye',
            'contact' => 'hanna@example.com',
            'message' => 'My Telebirr payout reference is pending since morning.',
        ])->assertCreated();

        $code = (string) $res->json('data.ticket_code');
        $this->assertStringStartsWith('GRS-', $code);

        $ticket = SupportTicket::where('ticket_code', $code)->first();
        $this->assertNotNull($ticket);
        $this->assertSame('payout', $ticket->topic);
        $this->assertSame('open', $ticket->status);
    }

    public function test_password_change_invalidates_stale_cookie_session_via_password_digest(): void
    {
        $headers = [
            'Origin' => 'http://localhost:5180',
            'Referer' => 'http://localhost:5180/login',
        ];

        $this->withHeaders($headers)->get('/sanctum/csrf-cookie')->assertNoContent();
        $this->withHeaders($headers)->postJson('/api/auth/login', [
            'phone' => '+251911223344',
            'password' => 'oldpassword123',
        ])->assertOk();

        // Simulate a stale browser session digest saved before a password update
        $this->withHeaders($headers)
            ->withSession([EnsureSessionMatchesPassword::SESSION_DIGEST_KEY => str_repeat('0', 64)])
            ->getJson('/api/auth/me')
            ->assertStatus(401);
    }

    public function test_login_locks_out_after_five_failed_attempts_per_phone(): void
    {
        RateLimiter::clear('login_failed:0911223344');

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', [
                'phone' => '0911223344',
                'password' => 'wrongpass123',
            ])->assertStatus(422);
        }

        $this->postJson('/api/auth/login', [
            'phone' => '+251911223344',
            'password' => 'oldpassword123',
        ])->assertStatus(429);

        RateLimiter::clear('login_failed:0911223344');
    }

    public function test_otp_requires_authentication_ownership_hashed_storage_and_cooldown(): void
    {
        $this->postJson('/api/auth/otp/send', ['phone' => '0911223344'])->assertStatus(401);
        $this->postJson('/api/auth/otp/verify', ['phone' => '0911223344', 'code' => '123456'])->assertStatus(401);

        Sanctum::actingAs($this->viewer);

        // Sending OTP for another user's phone is forbidden
        $this->postJson('/api/auth/otp/send', ['phone' => '0999887766'])->assertStatus(403);

        // Sending OTP stores HMAC digest (never plaintext) and enforces cooldown
        $this->postJson('/api/auth/otp/send', ['phone' => '0911223344'])
            ->assertOk()
            ->assertJsonPath('dev_otp', '123456');

        $this->assertNull(Cache::get('otp_0911223344'));
        $this->assertNotEmpty(Cache::get('otp_hash_0911223344'));

        $this->postJson('/api/auth/otp/send', ['phone' => '0911223344'])->assertStatus(429);

        $this->postJson('/api/auth/otp/verify', ['phone' => '0911223344', 'code' => '123456'])
            ->assertOk()
            ->assertJsonPath('is_verified', true);
    }

    public function test_weak_password_is_rejected_and_turnstile_dummy_secret_fails_in_production(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Test User',
            'phone' => '0911556677',
            'email' => 'weak@example.com',
            'birth_date' => now()->subYears(22)->toDateString(),
            'gender' => 'male',
            'password' => 'onlyletters',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['password']);

        $originalSecret = config('services.cloudflare.turnstile_secret_key');
        app()->detectEnvironment(fn () => 'production');
        try {
            config(['services.cloudflare.turnstile_secret_key' => '1x0000000000000000000000000000000AA']);
            $rule = new TurnstileRule;
            $validator = Validator::make(
                ['turnstile_token' => 'test-token'],
                ['turnstile_token' => [$rule]]
            );
            $this->assertTrue($validator->fails());
        } finally {
            app()->detectEnvironment(fn () => 'testing');
            config(['services.cloudflare.turnstile_secret_key' => $originalSecret]);
        }
    }

    public function test_resend_mailer_and_encrypted_queued_reset_notification_work_cleanly(): void
    {
        config(['services.resend.key' => 're_test_dummy_key_123']);

        $transport = Mail::mailer('resend')->getSymfonyTransport();
        $this->assertInstanceOf(ResendTransport::class, $transport);

        $notification = new ResetPasswordNotification(
            'test-reset-token',
            'https://gursha.com/reset-password?token=test-reset-token&email=dawit%40example.com'
        );

        $this->assertInstanceOf(ShouldQueue::class, $notification);
        $this->assertInstanceOf(ShouldBeEncrypted::class, $notification);
        $this->assertTrue($notification->afterCommit);

        $mailMessage = $notification->toMail($this->viewer);
        $this->assertSame('Reset your Gursha password', $mailMessage->subject);
        $this->assertStringContainsString('/reset-password?token=test-reset-token', (string) ($mailMessage->viewData['resetUrl'] ?? ''));

        // Render full HTML + text email through Laravel's array mailer and verify inline logo CID attachment
        config(['mail.default' => 'array']);
        Notification::sendNow($this->viewer, $notification);

        $sentMessages = Mail::mailer('array')->getSymfonyTransport()->messages();
        $this->assertCount(1, $sentMessages);

        $email = MessageConverter::toEmail($sentMessages[0]->getOriginalMessage());
        $html = (string) $email->getHtmlBody();
        $text = (string) $email->getTextBody();

        $this->assertStringContainsString('Gursha', $html);
        $this->assertStringContainsString('cid:', $html);
        $this->assertStringContainsString('/reset-password?token=test-reset-token', $html);
        $this->assertStringContainsString('Selam Dawit Mekonnen,', $text);
        $this->assertNotEmpty($email->getAttachments());
    }

    public function test_otp_enforces_cumulative_lockout_across_resends(): void
    {
        Sanctum::actingAs($this->viewer);

        // Simulate 3 resend rounds x 5 wrong guesses across separate 1-minute windows
        for ($round = 0; $round < 3; $round++) {
            $this->postJson('/api/auth/otp/send', ['phone' => '0911223344'])->assertOk();

            for ($attempt = 0; $attempt < 5; $attempt++) {
                $expectedStatus = ($round === 2 && $attempt === 4) ? 429 : 422;
                $this->postJson('/api/auth/otp/verify', [
                    'phone' => '0911223344',
                    'code' => '000000',
                ])->assertStatus($expectedStatus);
            }

            $this->travel(65)->seconds();

            foreach (['auth-otp-send', 'auth-otp-verify'] as $limiter) {
                $userKey = (string) $this->viewer->id;
                RateLimiter::clear(md5($limiter . $userKey));
                RateLimiter::clear($limiter . ':' . $userKey);
            }
        }

        // Resending or verifying after hitting cumulative failure cap remains locked at 429
        $this->postJson('/api/auth/otp/send', ['phone' => '0911223344'])
            ->assertStatus(429)
            ->assertJsonPath('message', 'Too many failed OTP attempts. Verification is temporarily locked for 1 hour.');
        $this->postJson('/api/auth/otp/verify', [
            'phone' => '0911223344',
            'code' => '123456',
        ])->assertStatus(429);
    }

    public function test_turnstile_rejects_empty_or_invalid_tokens_even_in_local_environment(): void
    {
        $originalSecret = config('services.cloudflare.turnstile_secret_key');
        app()->detectEnvironment(fn () => 'local');
        Http::fake([
            'challenges.cloudflare.com/turnstile/v0/siteverify' => Http::response([
                'success' => false,
                'error-codes' => ['invalid-input-response'],
            ], 200),
        ]);

        try {
            config(['services.cloudflare.turnstile_secret_key' => '0x4AAAAAAGecTestRealSecretKey']);
            $rule = new TurnstileRule;

            $emptyValidator = Validator::make(
                ['turnstile_token' => ''],
                ['turnstile_token' => ['required', $rule]]
            );
            $this->assertTrue($emptyValidator->fails());

            $badTokenValidator = Validator::make(
                ['turnstile_token' => 'dev-turnstile-token'],
                ['turnstile_token' => ['required', $rule]]
            );
            $this->assertTrue($badTokenValidator->fails());
        } finally {
            app()->detectEnvironment(fn () => 'testing');
            config(['services.cloudflare.turnstile_secret_key' => $originalSecret]);
        }
    }

    public function test_password_change_preserves_current_bearer_token_while_revoking_other_tokens(): void
    {
        $primaryToken = $this->viewer->createToken('primary-device')->plainTextToken;
        $otherToken = $this->viewer->createToken('other-device')->plainTextToken;

        $this->withHeaders(['Authorization' => "Bearer {$primaryToken}"])
            ->postJson('/api/auth/change-password', [
                'current_password' => 'oldpassword123',
                'password' => 'NewStrongPass123!',
                'password_confirmation' => 'NewStrongPass123!',
            ])->assertOk();

        // Caller's own active bearer token stays valid; the secondary token is revoked
        $this->app->make('auth')->forgetGuards();
        $this->withHeaders(['Authorization' => "Bearer {$primaryToken}"])
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.id', $this->viewer->id);

        $this->app->make('auth')->forgetGuards();
        $this->withHeaders(['Authorization' => "Bearer {$otherToken}"])
            ->getJson('/api/auth/me')
            ->assertStatus(401);
    }

    public function test_registration_exposes_real_generated_otp_instead_of_hardcoded_placeholder(): void
    {
        $sendOtpMock = $this->mock(SendPhoneOtpAction::class);
        $sendOtpMock->shouldReceive('execute')
            ->once()
            ->with('0911998877')
            ->andReturn('654321');

        $this->postJson('/api/auth/register', [
            'name' => 'Dynamic OTP Viewer',
            'phone' => '0911998877',
            'password' => 'StrongPass123!',
            'birth_date' => '1998-05-01',
            'gender' => 'female',
        ])->assertCreated()
            ->assertJsonPath('dev_otp', '654321');
    }

    public function test_otp_failure_counters_use_rate_limiter_with_bounded_ttl(): void
    {
        Sanctum::actingAs($this->viewer);

        $this->postJson('/api/auth/otp/send', ['phone' => '0911223344'])->assertOk();
        $this->postJson('/api/auth/otp/verify', [
            'phone' => '0911223344',
            'code' => '000000',
        ])->assertStatus(422);

        $this->assertSame(1, (int) RateLimiter::attempts('otp_attempts_0911223344'));
        $this->assertSame(1, (int) RateLimiter::attempts('otp_total_failures_0911223344'));
        $this->assertGreaterThan(0, RateLimiter::availableIn('otp_attempts_0911223344'));
        $this->assertGreaterThan(0, RateLimiter::availableIn('otp_total_failures_0911223344'));
    }
}
