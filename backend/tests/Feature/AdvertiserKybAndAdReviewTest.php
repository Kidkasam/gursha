<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use App\Shared\Models\AuditLog;
use App\Shared\Notifications\PlatformEventNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdvertiserKybAndAdReviewTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $advertiser;

    private User $viewer;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        Storage::fake('local');

        $this->admin = User::forceCreate([
            'name' => 'Compliance Admin',
            'phone' => '+251933100001',
            'email' => 'compliance-admin@gursha.et',
            'email_verified_at' => now(),
            'password' => bcrypt('StrongPass123!'),
            'role' => UserRole::ADMIN,
            'phone_verified_at' => now(),
        ]);

        $this->advertiser = User::forceCreate([
            'name' => 'Unverified Brand Rep',
            'phone' => '+251922100002',
            'email' => 'brand-kyb@gursha.et',
            'email_verified_at' => now(),
            'company_name' => 'Selam Foods PLC',
            'password' => bcrypt('StrongPass123!'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $this->viewer = User::forceCreate([
            'name' => 'Verified Earner',
            'phone' => '+251911100003',
            'email' => 'viewer-kyb@gursha.et',
            'email_verified_at' => now(),
            'password' => bcrypt('StrongPass123!'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
    }

    public function test_unverified_advertiser_deposit_queues_campaign_for_admin_review_and_blocks_premature_viewing(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Selam Biscuit Launch',
            'video_url' => 'https://example.com/selam.mp4',
            'budget' => 1000.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
        ]);

        $deposit = CampaignDeposit::create([
            'campaign_id' => $campaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'CHAPA-KYB-PENDING-1',
            'amount' => 1000.00,
            'gateway' => 'chapa',
            'status' => 'pending',
        ]);

        // Deposit settlement funds escrow cleanly but places an unverified advertiser's ad in PENDING_REVIEW
        app(FinalizeCampaignDepositAction::class)->execute($deposit, 'CHAPA-REF-KYB-1');

        $campaign->refresh();
        $this->assertEquals(CampaignStatus::PENDING_REVIEW, $campaign->status);
        $this->assertEquals(1000.00, (float) $campaign->remaining_budget);

        Notification::assertSentTo(
            $this->advertiser,
            PlatformEventNotification::class,
            fn (PlatformEventNotification $n): bool => $n->badge === 'Pending Ad Review'
        );

        // Hidden from viewer feed & viewer token generation while pending review
        Sanctum::actingAs($this->viewer);
        $this->getJson('/api/campaigns/feed')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->postJson("/api/campaigns/{$campaign->id}/token")
            ->assertStatus(403);

        // Owning advertiser cannot bypass moderation via self-service /status toggle
        Sanctum::actingAs($this->advertiser);
        $this->patchJson("/api/campaigns/{$campaign->id}/status", ['status' => 'active'])
            ->assertStatus(422);

        // Advertiser cannot self-approve via admin /review endpoint
        $this->postJson("/api/campaigns/{$campaign->id}/review", ['action' => 'approve'])
            ->assertStatus(403);

        // Admin previews video via signed token endpoint, then approves & publishes live
        Sanctum::actingAs($this->admin);
        $this->postJson("/api/campaigns/{$campaign->id}/token")
            ->assertOk()
            ->assertJsonPath('data.campaign_id', $campaign->id);

        $this->postJson("/api/campaigns/{$campaign->id}/review", [
            'action' => 'approve',
            'reason' => 'Ad creative matches local commercial policy.',
        ])->assertOk()
            ->assertJsonPath('data.status', CampaignStatus::ACTIVE->value);

        $campaign->refresh();
        $this->assertEquals(CampaignStatus::ACTIVE, $campaign->status);
        $this->assertSame((int) $this->admin->id, (int) $campaign->reviewed_by);
        $this->assertNotNull($campaign->reviewed_at);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'CAMPAIGN_APPROVED',
            'target_id' => $campaign->id,
        ]);

        // Viewer now sees the approved campaign cleanly in feed
        Sanctum::actingAs($this->viewer);
        $this->getJson('/api/campaigns/feed')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_rejecting_pending_review_campaign_reconciles_escrow_and_logs_audit(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Disallowed Ad Clip',
            'video_url' => 'https://example.com/disallowed.mp4',
            'budget' => 750.00,
            'remaining_budget' => 750.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::PENDING_REVIEW,
        ]);

        Sanctum::actingAs($this->admin);

        // Reject without reason is blocked
        $this->postJson("/api/campaigns/{$campaign->id}/review", ['action' => 'reject'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['reason']);

        $this->postJson("/api/campaigns/{$campaign->id}/review", [
            'action' => 'reject',
            'reason' => 'Unverified medical claim violates broadcast guidelines.',
        ])->assertOk()
            ->assertJsonPath('data.status', CampaignStatus::COMPLETED->value)
            ->assertJsonPath('data.remaining_budget', 0)
            ->assertJsonPath('data.refunded_amount', 750);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'CAMPAIGN_REJECTED',
            'target_id' => $campaign->id,
        ]);

        Notification::assertSentTo(
            $this->advertiser,
            PlatformEventNotification::class,
            fn (PlatformEventNotification $n): bool => $n->badge === 'Campaign Rejected'
        );
    }

    public function test_advertiser_kyb_submission_review_and_instant_activation_workflow(): void
    {
        $validPdf = UploadedFile::fake()->createWithContent(
            'trade-license.pdf',
            "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF"
        );
        $spoofedPdf = UploadedFile::fake()->createWithContent('fake.pdf', 'not-a-real-pdf');

        // Viewer cannot submit KYB documents
        Sanctum::actingAs($this->viewer);
        $this->post('/api/auth/advertiser/kyb', [
            'tin_number' => '0041289451',
            'business_license' => $validPdf,
        ], ['Accept' => 'application/json'])->assertStatus(403);

        // Advertiser invalid TIN & spoofed non-PDF file rejected
        Sanctum::actingAs($this->advertiser);
        $this->post('/api/auth/advertiser/kyb', [
            'tin_number' => '123',
            'business_license' => $spoofedPdf,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['tin_number']);

        $this->post('/api/auth/advertiser/kyb', [
            'tin_number' => '0041289451',
            'business_license' => $spoofedPdf,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['business_license']);

        // Valid Ethiopian 10-digit TIN + real PDF magic header succeeds
        $this->post('/api/auth/advertiser/kyb', [
            'company_name' => 'Selam Trading PLC',
            'tin_number' => '0041-2894-51',
            'business_license' => $validPdf,
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.kyb_status', 'pending')
            ->assertJsonPath('data.tin_number', '0041289451')
            ->assertJsonPath('data.has_business_license', true)
            ->assertJsonPath('data.advertiser_verified', false);

        $this->advertiser->refresh();
        $this->assertNotNull($this->advertiser->business_license_path);
        Storage::disk('local')->assertExists($this->advertiser->business_license_path);

        // Non-owner viewer is blocked from reading advertiser KYB trade license
        Sanctum::actingAs($this->viewer);
        $this->get("/api/auth/advertiser/kyb/{$this->advertiser->id}/document", ['Accept' => 'application/json'])
            ->assertStatus(403);

        // Admin streams private KYB license document & declines once, then approves after resubmission
        Sanctum::actingAs($this->admin);
        $this->get("/api/auth/advertiser/kyb/{$this->advertiser->id}/document")
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        $this->getJson('/api/auth/admin/users?role=advertiser&kyb=pending')
            ->assertOk()
            ->assertJsonPath('summary.pending_kyb', 1);

        $this->patchJson("/api/auth/admin/users/{$this->advertiser->id}/kyb", [
            'action' => 'reject',
            'reason' => 'License stamp corner cropped; please upload clear scan.',
        ])->assertOk()
            ->assertJsonPath('data.kyb_status', 'rejected')
            ->assertJsonPath('data.advertiser_verified', false);

        Notification::assertSentTo(
            $this->advertiser,
            PlatformEventNotification::class,
            fn (PlatformEventNotification $n): bool => $n->badge === 'KYB Action Needed'
        );

        // Advertiser resubmits updated PNG license & Admin approves KYB
        $validPng = UploadedFile::fake()->createWithContent(
            'license-clear.png',
            "\x89PNG\r\n\x1a\n" . str_repeat("\0", 64)
        );
        Sanctum::actingAs($this->advertiser);
        $this->post('/api/auth/advertiser/kyb', [
            'tin_number' => '0041289451',
            'business_license' => $validPng,
        ], ['Accept' => 'application/json'])->assertOk();

        Sanctum::actingAs($this->admin);
        $this->patchJson("/api/auth/admin/users/{$this->advertiser->id}/kyb", [
            'action' => 'approve',
        ])->assertOk()
            ->assertJsonPath('data.kyb_status', 'verified')
            ->assertJsonPath('data.advertiser_verified', true);

        $this->assertTrue(AuditLog::query()->where('action', 'ADVERTISER_KYB_APPROVED')->exists());
        Notification::assertSentTo(
            $this->advertiser,
            PlatformEventNotification::class,
            fn (PlatformEventNotification $n): bool => $n->badge === 'Verified Brand'
        );

        // Newly funded DRAFT campaign still queues for pre-publish admin content review even for a Verified Brand
        $newCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Verified Brand New Spot',
            'video_url' => 'https://example.com/instant.mp4',
            'budget' => 500.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
        ]);
        $newDeposit = CampaignDeposit::create([
            'campaign_id' => $newCampaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'CHAPA-VERIFIED-NEW-REVIEW',
            'amount' => 500.00,
            'gateway' => 'chapa',
            'status' => 'pending',
        ]);

        app(FinalizeCampaignDepositAction::class)->execute($newDeposit, 'CHAPA-REF-VERIFIED');

        $newCampaign->refresh();
        $this->assertEquals(CampaignStatus::PENDING_REVIEW, $newCampaign->status);
        $this->assertEquals(500.00, (float) $newCampaign->remaining_budget);

        Notification::assertSentTo(
            $this->advertiser,
            PlatformEventNotification::class,
            fn (PlatformEventNotification $n): bool => $n->badge === 'Pending Ad Review'
        );

        // Once admin approves the creative, it goes live; a later DEPLETED top-up reactivates immediately for Verified Brands
        Sanctum::actingAs($this->admin);
        $this->postJson("/api/campaigns/{$newCampaign->id}/review", [
            'action' => 'approve',
            'reason' => 'Creative approved for broadcast.',
        ])->assertOk()
            ->assertJsonPath('data.status', CampaignStatus::ACTIVE->value);

        $newCampaign->update([
            'remaining_budget' => 0.00,
            'status' => CampaignStatus::DEPLETED,
        ]);
        $topUpDeposit = CampaignDeposit::create([
            'campaign_id' => $newCampaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'CHAPA-VERIFIED-TOPUP',
            'amount' => 250.00,
            'gateway' => 'chapa',
            'status' => 'pending',
        ]);

        app(FinalizeCampaignDepositAction::class)->execute($topUpDeposit, 'CHAPA-REF-VERIFIED-TOPUP');

        $newCampaign->refresh();
        $this->assertEquals(CampaignStatus::ACTIVE, $newCampaign->status);
        $this->assertEquals(250.00, (float) $newCampaign->remaining_budget);

        // Duplicate TIN across another advertiser must be rejected on KYB submission & self-registration
        $secondAdvertiser = User::forceCreate([
            'name' => 'Competing Brand',
            'phone' => '+251922990088',
            'password' => bcrypt('secret123'),
            'role' => UserRole::ADVERTISER,
            'company_name' => 'Competing Brand PLC',
            'phone_verified_at' => now(),
        ]);

        Sanctum::actingAs($secondAdvertiser);
        $this->post('/api/auth/advertiser/kyb', [
            'tin_number' => '0041-2894-51',
            'business_license' => UploadedFile::fake()->createWithContent('other.pdf', '%PDF-1.4 duplicate'),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['tin_number']);

        $this->postJson('/api/auth/register', [
            'name' => 'Dup TIN Register',
            'phone' => '0922776655',
            'password' => 'StrongPass123!',
            'role' => 'advertiser',
            'company_name' => 'Dup TIN PLC',
            'tin_number' => '0041289451',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['tin_number']);
    }

    public function test_tin_unique_index_migration_preflight_reports_normalized_conflicts_without_leaking_secrets(): void
    {
        $migration = require app_path('Modules/AuthIdentity/Database/Migrations/2026_12_22_000006_add_unique_tin_index_to_users_table.php');
        $migration->down();

        try {
            $u1 = User::forceCreate([
                'name' => 'Legacy Brand A',
                'phone' => '+251922112201',
                'email' => 'secret-leak-check@example.com',
                'password' => bcrypt('secret123'),
                'role' => UserRole::ADVERTISER,
                'company_name' => 'Brand A PLC',
                'tin_number' => '0099112233',
            ]);
            $u2 = User::forceCreate([
                'name' => 'Legacy Brand B',
                'phone' => '+251922112202',
                'password' => bcrypt('secret123'),
                'role' => UserRole::ADVERTISER,
                'company_name' => 'Brand B PLC',
                'tin_number' => '0099-1122-33',
            ]);

            try {
                $migration->up();
                $this->fail('Expected RuntimeException for duplicate normalized TINs.');
            } catch (\RuntimeException $e) {
                $this->assertStringContainsString("tin 0099112233 => user ids [{$u1->id}, {$u2->id}]", $e->getMessage());
                $this->assertStringNotContainsString('secret-leak-check@example.com', $e->getMessage());
                $this->assertStringNotContainsString('251922112201', $e->getMessage());
            }
        } finally {
            User::whereIn('phone', ['+251922112201', '+251922112202'])->delete();
            $migration->up();
        }
    }

    public function test_advertiser_signup_supports_optional_trade_license_upload_and_validates_tin_dependency(): void
    {
        Storage::fake('local');

        $validPdf = UploadedFile::fake()->createWithContent(
            'ethiopian-trade-license.pdf',
            "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF"
        );
        $spoofedPdf = UploadedFile::fake()->createWithContent('bad-license.pdf', 'not-pdf-bytes');

        // Viewer accounts cannot upload a business_license on registration
        $this->post('/api/auth/register', [
            'name' => 'Viewer Doc Attempt',
            'phone' => '0911665544',
            'email' => 'viewer-doc@example.com',
            'role' => 'viewer',
            'birth_date' => '1998-01-01',
            'gender' => 'male',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
            'business_license' => $validPdf,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['business_license']);

        // Advertiser attaching trade license without 10-digit TIN is rejected cleanly
        $this->post('/api/auth/register', [
            'name' => 'Advertiser Missing TIN',
            'phone' => '0922665544',
            'email' => 'missing-tin-doc@example.com',
            'role' => 'advertiser',
            'company_name' => 'Abay Roasters PLC',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
            'business_license' => $validPdf,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['tin_number']);

        // Advertiser attaching spoofed header trade license is rejected cleanly
        $this->post('/api/auth/register', [
            'name' => 'Advertiser Spoofed Doc',
            'phone' => '0922665545',
            'email' => 'spoof-doc@example.com',
            'role' => 'advertiser',
            'company_name' => 'Abay Roasters PLC',
            'tin_number' => '0077112233',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
            'business_license' => $spoofedPdf,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['business_license']);

        // Valid advertiser signup with 10-digit formatted TIN + trade license queues KYB immediately
        $res = $this->post('/api/auth/register', [
            'name' => 'Mekdes Brand Lead',
            'phone' => '0922665546',
            'email' => 'mekdes@abay.example.com',
            'role' => 'advertiser',
            'company_name' => 'Abay Roasters PLC',
            'tin_number' => '0077-1122-33',
            'city' => 'Addis Ababa',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
            'business_license' => $validPdf,
        ], ['Accept' => 'application/json']);

        $res->assertCreated()
            ->assertJsonPath('data.role', 'advertiser')
            ->assertJsonPath('data.tin_number', '0077112233')
            ->assertJsonPath('data.kyb_status', 'pending')
            ->assertJsonPath('data.has_business_license', true)
            ->assertJsonPath('data.advertiser_verified', false);

        $created = User::where('phone', '0922665546')->firstOrFail();
        $this->assertNotNull($created->business_license_path);
        $this->assertNotNull($created->kyb_submitted_at);
        Storage::disk('local')->assertExists($created->business_license_path);
        $this->assertTrue(
            AuditLog::where('action', 'ADVERTISER_KYB_SUBMITTED')
                ->where('target_id', (string) $created->id)
                ->exists()
        );

        // Promoted advertiser without company_name must provide company_name on /api/auth/advertiser/kyb
        $noCompanyAdvertiser = User::forceCreate([
            'name' => 'No Company Brand',
            'phone' => '+251922669911',
            'password' => bcrypt('StrongPass123!'),
            'role' => UserRole::ADVERTISER,
            'company_name' => null,
            'phone_verified_at' => now(),
        ]);

        Sanctum::actingAs($noCompanyAdvertiser);
        $this->post('/api/auth/advertiser/kyb', [
            'tin_number' => '0088112233',
            'business_license' => UploadedFile::fake()->createWithContent('kyb.pdf', "%PDF-1.4\n%%EOF"),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['company_name']);
    }

    public function test_api_user_uses_user_resource_guards_mass_assignment_and_audits_kyb_document_views(): void
    {
        $massAssigned = User::create([
            'name' => 'Untrusted Caller',
            'phone' => '+251944112233',
            'password' => bcrypt('StrongPass123!'),
            'role' => 'admin',
            'kyb_status' => 'verified',
            'suspended_at' => now(),
            'advertiser_verified_at' => now(),
        ]);

        $massAssigned->refresh();
        $this->assertNull($massAssigned->suspended_at);
        $this->assertNull($massAssigned->advertiser_verified_at);
        $this->assertSame(UserRole::VIEWER, $massAssigned->role);

        $docPath = 'kyb-documents/' . $this->advertiser->id . '/license.pdf';
        Storage::disk('local')->put($docPath, "%PDF-1.4\n%%EOF");
        $this->advertiser->forceFill([
            'tin_number' => '0099112233',
            'business_license_path' => $docPath,
            'kyb_status' => 'pending',
        ])->save();

        Sanctum::actingAs($this->advertiser);
        $userRes = $this->getJson('/api/user')->assertOk();
        $userRes->assertJsonPath('data.id', $this->advertiser->id)
            ->assertJsonPath('data.has_business_license', true)
            ->assertJsonMissingPath('data.business_license_path');
        $this->assertStringNotContainsString($docPath, (string) $userRes->getContent());

        Sanctum::actingAs($this->admin);
        $this->get("/api/auth/advertiser/kyb/{$this->advertiser->id}/document")
            ->assertOk();

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'ADVERTISER_KYB_DOCUMENT_VIEWED',
            'target_id' => (string) $this->advertiser->id,
            'user_id' => $this->admin->id,
        ]);
    }

    public function test_unauthenticated_api_request_with_html_accept_returns_401_json_instead_of_login_route_error(): void
    {
        $this->get('/api/user', ['Accept' => 'text/html,application/xhtml+xml'])
            ->assertStatus(401)
            ->assertJson(['message' => 'Unauthenticated.']);

        $this->get('/api/auth/me', ['Accept' => 'text/html'])
            ->assertStatus(401)
            ->assertJson(['message' => 'Unauthenticated.']);
    }
}
