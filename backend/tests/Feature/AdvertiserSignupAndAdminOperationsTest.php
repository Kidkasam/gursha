<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Http\Middleware\EnsureSessionMatchesPassword;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Models\AuditLog;
use App\Shared\Models\SupportTicket;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdvertiserSignupAndAdminOperationsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $viewer;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        $this->admin = User::forceCreate([
            'name' => 'Control Admin',
            'phone' => '+251933000001',
            'email' => 'admin-ops@gursha.et',
            'password' => bcrypt('secret1234'),
            'role' => UserRole::ADMIN,
            'phone_verified_at' => now(),
            'email_verified_at' => now(),
        ]);

        $this->viewer = User::forceCreate([
            'name' => 'Abebe Viewer',
            'phone' => '+251911000010',
            'email' => 'abebe@gursha.et',
            'password' => bcrypt('secret1234'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
    }

    public function test_self_serve_advertiser_signup_requires_company_and_blocks_admin_escalation(): void
    {
        // Attempting admin self-registration is blocked
        $this->postJson('/api/auth/register', [
            'name' => 'Fake Admin',
            'phone' => '0911777888',
            'email' => 'fakeadmin@example.com',
            'role' => 'admin',
            'company_name' => 'Fake Org',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['role']);

        // Advertiser without company_name is rejected
        $this->postJson('/api/auth/register', [
            'name' => 'Brand Rep',
            'phone' => '0911777889',
            'email' => 'brandrep@example.com',
            'role' => 'advertiser',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['company_name']);

        // Valid advertiser self-registration succeeds without viewer-only DOB/gender
        $res = $this->postJson('/api/auth/register', [
            'name' => 'Hanna Tesfaye',
            'phone' => '0911888999',
            'email' => 'hanna@dashen.example.com',
            'role' => 'advertiser',
            'company_name' => 'Dashen Roasters PLC',
            'city' => 'Addis Ababa',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
        ]);

        $res->assertCreated()
            ->assertJsonPath('data.role', 'advertiser')
            ->assertJsonPath('data.company_name', 'Dashen Roasters PLC')
            ->assertJsonPath('data.email_verified', false);

        $this->assertDatabaseHas('users', [
            'phone' => '0911888999',
            'role' => UserRole::ADVERTISER->value,
            'company_name' => 'Dashen Roasters PLC',
        ]);
    }

    public function test_admin_can_list_users_switch_role_and_suspend_revoking_access(): void
    {
        Sanctum::actingAs($this->viewer);
        $this->getJson('/api/auth/admin/users')->assertStatus(403);

        Sanctum::actingAs($this->admin);
        $listRes = $this->getJson('/api/auth/admin/users?q=Abebe');
        $listRes->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->viewer->id)
            ->assertJsonPath('summary.total', 2)
            ->assertJsonPath('summary.viewers', 1);

        // Promote viewer to advertiser
        $this->patchJson("/api/auth/admin/users/{$this->viewer->id}/role", [
            'role' => 'advertiser',
            'company_name' => 'Abebe Media PLC',
        ])->assertOk()
            ->assertJsonPath('data.role', 'advertiser')
            ->assertJsonPath('data.company_name', 'Abebe Media PLC');

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'USER_ROLE_UPDATED',
            'target_id' => (string) $this->viewer->id,
        ]);

        // Admin cannot suspend another admin or self
        $this->patchJson("/api/auth/admin/users/{$this->admin->id}/suspension", [
            'suspended' => true,
        ])->assertStatus(422);

        // Issue a personal access token for the viewer, then suspend the user
        $plainToken = $this->viewer->createToken('test-token')->plainTextToken;

        $this->patchJson("/api/auth/admin/users/{$this->viewer->id}/suspension", [
            'suspended' => true,
            'reason' => 'Automated click-farm behavior',
        ])->assertOk()
            ->assertJsonPath('data.suspended', true);

        // Bearer tokens were purged
        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Clear cached Sanctum guard user from earlier admin request before probing bearer token
        $this->app->make('auth')->forgetGuards();

        // Suspended account cannot authenticate with previously issued token or log in
        $this->withHeaders(['Authorization' => "Bearer {$plainToken}"])
            ->getJson('/api/auth/me')
            ->assertStatus(401);

        $this->postJson('/api/auth/login', [
            'phone' => $this->viewer->phone,
            'password' => 'secret1234',
        ])->assertStatus(403);

        // Reactivating restores sign-in access
        Sanctum::actingAs($this->admin);
        $this->patchJson("/api/auth/admin/users/{$this->viewer->id}/suspension", [
            'suspended' => false,
        ])->assertOk()
            ->assertJsonPath('data.suspended', false);

        $this->postJson('/api/auth/login', [
            'phone' => $this->viewer->phone,
            'password' => 'secret1234',
        ])->assertOk();
    }

    public function test_admin_can_review_support_tickets_and_query_audit_logs(): void
    {
        $ticketRes = $this->postJson('/api/support/contact', [
            'topic' => 'payout',
            'name' => 'Kebede Alemu',
            'contact' => '0911445566',
            'message' => 'My Telebirr cashout status stayed pending.',
        ])->assertCreated();

        $ticketId = (int) $ticketRes->json('data.id');
        $ticketCode = (string) $ticketRes->json('data.ticket_code');

        Sanctum::actingAs($this->viewer);
        $this->getJson('/api/admin/support-tickets')->assertStatus(403);
        $this->getJson('/api/admin/audit-logs')->assertStatus(403);

        Sanctum::actingAs($this->admin);

        $this->getJson("/api/admin/support-tickets?status=open&q={$ticketCode}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.ticket_code', $ticketCode)
            ->assertJsonPath('summary.open', 1);

        $this->patchJson("/api/admin/support-tickets/{$ticketId}", [
            'status' => 'resolved',
            'admin_notes' => 'Verified reference in Chapa queue and cleared.',
        ])->assertOk()
            ->assertJsonPath('data.status', 'resolved')
            ->assertJsonPath('data.admin_notes', 'Verified reference in Chapa queue and cleared.')
            ->assertJsonPath('data.resolver_name', $this->admin->name);

        $ticket = SupportTicket::findOrFail($ticketId);
        $this->assertSame($this->admin->id, $ticket->resolved_by);
        $this->assertNotNull($ticket->resolved_at);

        $auditRes = $this->getJson('/api/admin/audit-logs?action=SUPPORT_TICKET_UPDATED');
        $auditRes->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.action', 'SUPPORT_TICKET_UPDATED')
            ->assertJsonPath('data.0.actor.id', $this->admin->id);

        $this->assertContains('SUPPORT_TICKET_UPDATED', $auditRes->json('actions'));
        $this->assertTrue(AuditLog::where('action', 'SUPPORT_TICKET_UPDATED')->exists());
    }

    public function test_suspended_user_with_cookie_session_is_evicted_without_session_digest_key(): void
    {
        $headers = [
            'Origin' => 'http://localhost:5180',
            'Referer' => 'http://localhost:5180/login',
        ];

        $this->withHeaders($headers)->get('/sanctum/csrf-cookie')->assertNoContent();
        $this->withHeaders($headers)->postJson('/api/auth/login', [
            'phone' => $this->viewer->phone,
            'password' => 'secret1234',
        ])->assertOk();

        // Simulate session without gursha_pwd_digest (e.g. Redis session store after DB-only session purge)
        $this->withHeaders($headers)
            ->withSession([EnsureSessionMatchesPassword::SESSION_DIGEST_KEY => ''])
            ->getJson('/api/auth/me')
            ->assertOk();

        $this->viewer->forceFill([
            'suspended_at' => now(),
            'suspension_reason' => 'Automated abuse',
        ])->save();

        // Clear cached guard instance across requests inside a single PHPUnit test
        $this->app->make('auth')->forgetGuards();

        $this->withHeaders($headers)
            ->withSession([EnsureSessionMatchesPassword::SESSION_DIGEST_KEY => ''])
            ->getJson('/api/auth/me')
            ->assertStatus(403)
            ->assertJson(['message' => 'This account has been suspended.']);

        $this->app->make('auth')->forgetGuards();

        $this->withHeaders($headers)
            ->getJson('/api/auth/me')
            ->assertStatus(401);
    }

    public function test_stateless_bearer_suspended_user_is_blocked_and_token_revoked_by_middleware(): void
    {
        $bearerToken = $this->viewer->createToken('stateless-cli')->plainTextToken;

        // Suspend directly at DB layer without going through AdminUserController token purge
        $this->viewer->forceFill([
            'suspended_at' => now(),
            'suspension_reason' => 'Suspended directly for audit check',
        ])->save();

        $this->app->make('auth')->forgetGuards();

        $this->withHeaders(['Authorization' => "Bearer {$bearerToken}"])
            ->getJson('/api/auth/me')
            ->assertStatus(403)
            ->assertJson(['message' => 'This account has been suspended.']);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_admin_role_switch_blocks_open_campaigns_or_payouts_and_revokes_sessions(): void
    {
        $advertiser = User::forceCreate([
            'name' => 'Active Campaign Owner',
            'phone' => '+251922000055',
            'password' => bcrypt('secret1234'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);
        $advToken = $advertiser->createToken('adv-web')->plainTextToken;

        $campaign = Campaign::create([
            'advertiser_id' => $advertiser->id,
            'title' => 'Open Active Ad',
            'video_url' => 'https://example.com/open-role.mp4',
            'budget' => 500.00,
            'remaining_budget' => 500.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::ACTIVE,
        ]);

        Cache::put('admin:users:summary', ['cached' => true], 60);
        Sanctum::actingAs($this->admin);
        foreach ([CampaignStatus::ACTIVE, CampaignStatus::PAUSED, CampaignStatus::PENDING_REVIEW] as $openStatus) {
            $campaign->forceFill(['status' => $openStatus])->save();
            $this->patchJson("/api/auth/admin/users/{$advertiser->id}/role", [
                'role' => 'viewer',
            ])->assertStatus(422);
        }

        // Funded campaign with DRAFT/DEPLETED status still blocks switch while remaining_budget > 0
        $campaign->forceFill(['status' => CampaignStatus::DRAFT, 'remaining_budget' => 25.00])->save();
        $this->patchJson("/api/auth/admin/users/{$advertiser->id}/role", [
            'role' => 'viewer',
        ])->assertStatus(422);

        $this->assertEquals(UserRole::ADVERTISER, $advertiser->fresh()->role);
        $this->assertDatabaseCount('personal_access_tokens', 1);
        $this->assertTrue(Cache::has('admin:users:summary'));
        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'USER_ROLE_UPDATED',
            'target_id' => (string) $advertiser->id,
        ]);

        $viewerToken = $this->viewer->createToken('viewer-app')->plainTextToken;
        $this->assertNotEmpty($advToken);
        $this->assertNotEmpty($viewerToken);

        $withdrawal = WithdrawalRequest::create([
            'reference' => 'WD-ROLE-GUARD-01',
            'user_id' => $this->viewer->id,
            'amount' => 150.00,
            'method' => 'telebirr',
            'account_number' => '+251911000010',
            'status' => WithdrawalStatus::PENDING,
        ]);

        foreach ([WithdrawalStatus::PENDING, WithdrawalStatus::PROCESSING] as $openWdStatus) {
            $withdrawal->forceFill(['status' => $openWdStatus])->save();
            $this->patchJson("/api/auth/admin/users/{$this->viewer->id}/role", [
                'role' => 'advertiser',
            ])->assertStatus(422);
        }

        $this->assertEquals(UserRole::VIEWER, $this->viewer->fresh()->role);
        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $this->viewer->id,
        ]);
        $this->assertTrue(Cache::has('admin:users:summary'));
        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'USER_ROLE_UPDATED',
            'target_id' => (string) $this->viewer->id,
        ]);

        $cleanViewer = User::forceCreate([
            'name' => 'Clean Switch Viewer',
            'phone' => '+251911000088',
            'password' => bcrypt('secret1234'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
            'remember_token' => 'initial_remember_token_123456',
        ]);
        $token = $cleanViewer->createToken('mobile')->plainTextToken;

        $this->patchJson("/api/auth/admin/users/{$cleanViewer->id}/role", [
            'role' => 'advertiser',
            'company_name' => 'Switch PLC',
        ])->assertOk()
            ->assertJsonPath('data.role', 'advertiser');

        $cleanViewer->refresh();
        $this->assertEquals(UserRole::ADVERTISER, $cleanViewer->role);
        $this->assertNotSame('initial_remember_token_123456', $cleanViewer->remember_token);
        $this->assertFalse(Cache::has('admin:users:summary'));
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'USER_ROLE_UPDATED',
            'target_id' => (string) $cleanViewer->id,
        ]);
        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $cleanViewer->id,
        ]);

        $this->app->make('auth')->forgetGuards();
        $this->withHeaders(['Authorization' => "Bearer {$token}"])
            ->getJson('/api/auth/me')
            ->assertStatus(401);
    }
}
