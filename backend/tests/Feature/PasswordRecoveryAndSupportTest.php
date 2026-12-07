<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Notifications\ResetPasswordNotification;
use App\Shared\Enums\UserRole;
use App\Shared\Models\AuditLog;
use App\Shared\Models\SupportTicket;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PasswordRecoveryAndSupportTest extends TestCase
{
    use RefreshDatabase;

    private User $viewer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->viewer = User::create([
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
}
