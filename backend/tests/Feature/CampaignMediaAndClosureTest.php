<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use App\Shared\Notifications\PlatformEventNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CampaignMediaAndClosureTest extends TestCase
{
    use RefreshDatabase;

    private User $advertiser;

    private User $otherAdvertiser;

    private User $viewer;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->advertiser = User::create([
            'name' => 'Habesha Roasters',
            'company_name' => 'Habesha Coffee PLC',
            'phone' => '+251922334455',
            'email' => 'ads@habeshacoffee.et',
            'email_verified_at' => now(),
            'password' => 'password123',
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
            'kyb_status' => 'verified',
            'advertiser_verified_at' => now(),
        ]);

        $this->otherAdvertiser = User::create([
            'name' => 'Other Advertiser',
            'company_name' => 'Other Co',
            'phone' => '+251922334466',
            'password' => 'password123',
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
            'kyb_status' => 'verified',
            'advertiser_verified_at' => now(),
        ]);

        $this->viewer = User::create([
            'name' => 'Verified Viewer',
            'phone' => '+251911223344',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $this->admin = User::create([
            'name' => 'Operations Admin',
            'phone' => '+251933445566',
            'password' => 'password123',
            'role' => UserRole::ADMIN,
            'phone_verified_at' => now(),
        ]);
    }

    public function test_advertiser_can_upload_video_and_stream_requires_valid_signed_token(): void
    {
        Storage::fake('local');

        $payload = str_repeat('0123456789abcdef', 128);
        $mp4Header = (string) hex2bin('000000146674797069736f6d0000020069736f6d') . pack('N', 8 + strlen($payload)) . 'mdat';
        $fakeVideoBytes = $mp4Header . $payload;
        $uploadedFile = UploadedFile::fake()->createWithContent('spot.mp4', $fakeVideoBytes);
        $spoofedFile = UploadedFile::fake()->createWithContent('fake.mp4', 'not-a-real-video-payload');

        // Viewers cannot upload campaign creatives
        Sanctum::actingAs($this->viewer);
        $this->postJson('/api/campaigns/media', ['video' => $uploadedFile])
            ->assertStatus(403);

        // Advertiser uploads video creative (spoofed non-video file is rejected 422)
        Sanctum::actingAs($this->advertiser);
        $this->post('/api/campaigns/media', ['video' => $spoofedFile], ['Accept' => 'application/json'])
            ->assertStatus(422);

        $uploadRes = $this->post('/api/campaigns/media', ['video' => $uploadedFile], ['Accept' => 'application/json']);
        $uploadRes->assertCreated();
        $mediaPath = (string) $uploadRes->json('data.media_path');
        $this->assertStringStartsWith("campaign-videos/{$this->advertiser->id}/", $mediaPath);
        Storage::disk('local')->assertExists($mediaPath);

        // Other advertiser cannot steal this media_path
        Sanctum::actingAs($this->otherAdvertiser);
        $this->postJson('/api/campaigns', [
            'title' => 'Stolen Media Attempt',
            'media_path' => $mediaPath,
            'budget' => 500,
            'reward_per_view' => 5,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['media_path']);

        // Owning advertiser creates campaign with uploaded media_path and manual bank ref
        Sanctum::actingAs($this->advertiser);
        $createRes = $this->postJson('/api/campaigns', [
            'title' => 'Uploaded Video Campaign',
            'media_path' => $mediaPath,
            'budget' => 500,
            'reward_per_view' => 5,
            'payment_method' => 'manual_bank',
            'bank_reference' => 'FT261215UPLOAD01',
            'proof_note' => 'CBE mobile transfer',
        ]);
        $createRes->assertCreated()
            ->assertJsonPath('data.has_uploaded_media', true)
            ->assertJsonPath('requires_manual_approval', true);

        $campaignId = (int) $createRes->json('data.id');
        Campaign::where('id', $campaignId)->update([
            'status' => CampaignStatus::ACTIVE,
            'remaining_budget' => 500,
        ]);

        // Stream rejects missing or tampered token
        $this->get("/api/campaigns/{$campaignId}/stream")->assertStatus(403);
        $this->get("/api/campaigns/{$campaignId}/stream?token=invalid.tampered")->assertStatus(403);

        // Viewer fetches signed local stream token (works even in production without Cloudflare Stream keys)
        Sanctum::actingAs($this->viewer);
        app()->detectEnvironment(fn () => 'production');
        try {
            $tokenRes = $this->postJson("/api/campaigns/{$campaignId}/token");
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
        $tokenRes->assertOk();
        $streamUrl = (string) $tokenRes->json('data.stream_url');
        $this->assertStringContainsString("/api/campaigns/{$campaignId}/stream?token=", $streamUrl);

        // Valid token serves video bytes and supports HTTP Byte-Range 206 partial content
        $fullStream = $this->get($streamUrl);
        $fullStream->assertOk()
            ->assertHeader('Accept-Ranges', 'bytes');

        $rangeStream = $this->withHeaders(['Range' => 'bytes=0-31'])->get($streamUrl);
        $rangeStream->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 0-31/' . strlen($fakeVideoBytes));
    }

    public function test_manual_bank_deposit_enforces_unique_reference_and_admin_verification_workflow(): void
    {
        Notification::fake();

        Sanctum::actingAs($this->advertiser);
        $res1 = $this->postJson('/api/campaigns', [
            'title' => 'Bank Deposit Ad 1',
            'video_url' => 'https://cdn.example.com/ad1.mp4',
            'budget' => 1000,
            'reward_per_view' => 5,
            'payment_method' => 'manual_bank',
            'bank_reference' => 'FT261215CBE999',
            'proof_note' => 'Paid from CBE 1000234',
        ]);
        $res1->assertCreated()
            ->assertJsonPath('data.status', CampaignStatus::DRAFT->value)
            ->assertJsonPath('requires_manual_approval', true);

        $campaignId = (int) $res1->json('data.id');
        $depositId = (int) $res1->json('deposit_id');

        // Reusing the exact same bank reference must be rejected (422)
        $this->postJson('/api/campaigns', [
            'title' => 'Duplicate Bank Proof Ad',
            'video_url' => 'https://cdn.example.com/ad2.mp4',
            'budget' => 1000,
            'reward_per_view' => 5,
            'payment_method' => 'manual_bank',
            'bank_reference' => 'ft261215cbe999',
        ])->assertStatus(422);

        // Admin reviews pending deposits and approves first one
        Sanctum::actingAs($this->admin);
        $this->getJson('/api/campaigns/admin/deposits?status=pending')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.gateway_reference', 'FT261215CBE999');

        $this->postJson("/api/campaigns/admin/deposits/{$depositId}/approve", [
            'admin_note' => 'Confirmed in CBE statement',
        ])->assertOk()
            ->assertJsonPath('data.campaign_status', CampaignStatus::ACTIVE->value);

        $campaign = Campaign::findOrFail($campaignId);
        $this->assertEquals(CampaignStatus::ACTIVE, $campaign->status);
        $this->assertEquals(1000.0, (float) $campaign->remaining_budget);

        Notification::assertSentTo($this->advertiser, PlatformEventNotification::class);

        // Submitting top-up bank proof and rejecting it logs rejection & notifies advertiser
        Sanctum::actingAs($this->advertiser);
        $topUpRes = $this->withHeaders(['Idempotency-Key' => 'bank-topup-reject-01'])
            ->postJson('/api/campaigns/top-up', [
                'campaign_id' => $campaignId,
                'amount' => 500,
                'payment_method' => 'manual_bank',
                'bank_reference' => 'FT261215BAD002',
            ])->assertOk();

        $topUpDepositId = (int) $topUpRes->json('deposit_id');

        Sanctum::actingAs($this->admin);
        $this->postJson("/api/campaigns/admin/deposits/{$topUpDepositId}/reject", [
            'reason' => 'Reference not visible in statement.',
        ])->assertOk()
            ->assertJsonPath('data.status', 'failed');

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'DEPOSIT_APPROVED',
            'target_id' => (string) $depositId,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'DEPOSIT_REJECTED',
            'target_id' => (string) $topUpDepositId,
        ]);
        $this->assertSame('failed', CampaignDeposit::findOrFail($topUpDepositId)->status);
    }

    public function test_campaign_closure_and_expiration_command_reconcile_unspent_escrow(): void
    {
        Notification::fake();

        $manualCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Early Closure Campaign',
            'video_url' => 'https://cdn.example.com/ad-close.mp4',
            'budget' => 1000,
            'remaining_budget' => 425.50,
            'reward_per_view' => 5,
            'status' => CampaignStatus::ACTIVE,
            'started_at' => now()->subDays(2),
            'completed_at' => now()->addDays(10),
        ]);

        $expiredCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Expired Schedule Campaign',
            'video_url' => 'https://cdn.example.com/ad-expired.mp4',
            'budget' => 800,
            'remaining_budget' => 120.00,
            'reward_per_view' => 5,
            'status' => CampaignStatus::ACTIVE,
            'started_at' => now()->subDays(10),
            'completed_at' => now()->subHour(),
        ]);

        // Manual close by owning advertiser reconciles 425.50 ETB unspent balance
        Sanctum::actingAs($this->advertiser);
        $this->postJson("/api/campaigns/{$manualCampaign->id}/close", [
            'reason' => 'Holiday promotion finished early',
        ])->assertOk()
            ->assertJsonPath('refunded_amount', 425.5)
            ->assertJsonPath('data.status', CampaignStatus::COMPLETED->value)
            ->assertJsonPath('data.remaining_budget', 0);

        // Closed campaigns cannot be reopened or topped up
        $this->patchJson("/api/campaigns/{$manualCampaign->id}/status", [
            'status' => 'active',
        ])->assertStatus(422);

        $this->withHeaders(['Idempotency-Key' => 'closed-topup-01'])
            ->postJson('/api/campaigns/top-up', [
                'campaign_id' => $manualCampaign->id,
                'amount' => 100,
            ])->assertStatus(422);

        // Scheduled command automatically closes expired campaign and reconciles unspent 120.00 ETB
        $this->artisan('campaigns:expire-ended')
            ->assertExitCode(0);

        $expiredCampaign->refresh();
        $this->assertEquals(CampaignStatus::COMPLETED, $expiredCampaign->status);
        $this->assertEquals(0.0, (float) $expiredCampaign->remaining_budget);
        $this->assertEquals(120.0, (float) $expiredCampaign->refunded_amount);
        $this->assertNotNull($expiredCampaign->closed_at);

        Notification::assertSentTo($this->advertiser, PlatformEventNotification::class);
    }

    public function test_verify_et_auto_verifies_manual_bank_deposit_and_admin_can_recheck(): void
    {
        Notification::fake();

        config([
            'services.verify_et.enabled' => true,
            'services.verify_et.api_key' => 'verify-et-test-key',
            'services.verify_et.base_url' => 'https://verify.et',
            'services.verify_et.expected_account' => '1000123456789',
        ]);

        Http::fake([
            'https://verify.et/api/verify?waitMs=5000' => Http::sequence()
                ->push([
                    'success' => true,
                    'data' => [
                        [
                            'bank' => 'cbe',
                            'status' => 'success',
                            'verified' => true,
                            'amount' => 1000.00,
                            'receiverAccount' => '1****6789',
                            'settlementAccountMatch' => [
                                'matched' => true,
                                'matchedSettlementAccount' => '1000123456789',
                            ],
                        ],
                    ],
                ], 200)
                ->push([
                    'success' => true,
                    'data' => [
                        [
                            'bank' => 'cbe',
                            'status' => 'success',
                            'verified' => true,
                            'amount' => 400.00,
                            'receiverAccount' => '1****9999',
                            'settlementAccountMatch' => [
                                'matched' => false,
                            ],
                        ],
                    ],
                ], 200),
            'https://verify.et/api/verify?waitMs=8000' => Http::sequence()
                ->push([
                    'success' => true,
                    'data' => [
                        [
                            'bank' => 'telebirr',
                            'status' => 'success',
                            'verified' => true,
                            'amount' => 200.00,
                            'receiverAccount' => '1000123456789',
                        ],
                    ],
                ], 200)
                ->push([
                    'success' => true,
                    'message' => 'Verification queued.',
                    'data' => [],
                    'requestId' => 'req-verify-et-202',
                    'links' => [
                        'statusUrl' => '/api/verify/req-verify-et-202',
                        'pollAfterMs' => 0,
                    ],
                ], 202),
            'https://verify.et/api/verify/req-verify-et-202' => Http::response([
                'success' => true,
                'data' => [
                    'requestId' => 'req-verify-et-202',
                    'processingStatus' => 'completed',
                    'status' => 'success',
                    'verified' => true,
                    'amount' => 500.00,
                    'receiverAccount' => '1****6789',
                ],
            ], 200),
        ]);

        // 1. Auto-verified immediately on creation (masked receiver + mixed-case receipt token preserved)
        Sanctum::actingAs($this->advertiser);
        $autoRes = $this->postJson('/api/campaigns', [
            'title' => 'Verify.et Auto Campaign',
            'video_url' => 'https://cdn.example.com/auto.mp4',
            'budget' => 1000,
            'reward_per_view' => 5,
            'payment_method' => 'manual_bank',
            'bank_provider' => 'cbe',
            'bank_reference' => 'FT261215AutoRcpt1',
        ]);

        $autoRes->assertCreated()
            ->assertJsonPath('verified_via_api', true)
            ->assertJsonPath('requires_manual_approval', false)
            ->assertJsonPath('bank_provider', 'cbe')
            ->assertJsonPath('data.status', CampaignStatus::ACTIVE->value);

        $campaignId = (int) $autoRes->json('data.id');
        $autoDepositId = (int) $autoRes->json('deposit_id');
        $autoDeposit = CampaignDeposit::findOrFail($autoDepositId);
        $this->assertSame('completed', $autoDeposit->status);
        $this->assertSame('FT261215AutoRcpt1', $autoDeposit->gateway_reference);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'DEPOSIT_AUTO_VERIFIED',
            'target_id' => (string) $autoDepositId,
        ]);

        // Verify live Verify.ET request headers & payload structure
        Http::assertSent(function ($request) {
            return $request->url() === 'https://verify.et/api/verify?waitMs=5000'
                && $request->hasHeader('x-api-key', 'verify-et-test-key')
                && $request->hasHeader('Idempotency-Key')
                && ($request->data()['bank'] ?? null) === 'cbe'
                && ($request->data()['reference'] ?? null) === 'FT261215AutoRcpt1'
                && ($request->data()['settlementAccount'] ?? null) === '1000123456789'
                && ($request->data()['accountNumber'] ?? null) === '1000123456789';
        });

        // 2. Underpaid receipt stays pending and does not credit escrow
        $underpaidRes = $this->withHeaders(['Idempotency-Key' => 'verify-et-topup-01'])
            ->postJson('/api/campaigns/top-up', [
                'campaign_id' => $campaignId,
                'amount' => 500,
                'payment_method' => 'manual_bank',
                'bank_provider' => 'telebirr',
                'bank_reference' => 'TB261215RETRY02',
            ])->assertOk()
            ->assertJsonPath('verified_via_api', false)
            ->assertJsonPath('verification_status', 'amount_mismatch')
            ->assertJsonPath('requires_manual_approval', true);

        $pendingDepositId = (int) $underpaidRes->json('deposit_id');

        // 3. Account mismatch receipt stays pending
        $this->withHeaders(['Idempotency-Key' => 'verify-et-topup-02'])
            ->postJson('/api/campaigns/top-up', [
                'campaign_id' => $campaignId,
                'amount' => 400,
                'payment_method' => 'manual_bank',
                'bank_provider' => 'cbe',
                'bank_reference' => 'FT261215WRONGACC',
            ])->assertOk()
            ->assertJsonPath('verified_via_api', false)
            ->assertJsonPath('verification_status', 'account_mismatch')
            ->assertJsonPath('requires_manual_approval', true);

        // 4. Admin triggers re-check once corrected -> handles 202 queued poll and credits escrow cleanly
        Sanctum::actingAs($this->admin);
        $this->postJson("/api/campaigns/admin/deposits/{$pendingDepositId}/auto-verify", [
            'admin_note' => 'Verified on retry',
        ])->assertOk()
            ->assertJsonPath('verified', true)
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.remaining_budget', 1500);
    }

    public function test_media_upload_and_stream_respect_pluggable_cloud_media_disk(): void
    {
        Storage::fake('r2');
        Storage::disk('r2')->buildTemporaryUrlsUsing(
            fn (string $path, $expiration): string => 'https://r2.example.com/signed/' . ltrim($path, '/') . '?exp=' . $expiration->timestamp
        );
        config(['filesystems.media_disk' => 'r2']);

        $payload = str_repeat('abcdef0123456789', 64);
        $mp4Header = (string) hex2bin('000000146674797069736f6d0000020069736f6d') . pack('N', 8 + strlen($payload)) . 'mdat';
        $uploadedFile = UploadedFile::fake()->createWithContent('cloud.mp4', $mp4Header . $payload);

        Sanctum::actingAs($this->advertiser);
        $uploadRes = $this->post('/api/campaigns/media', ['video' => $uploadedFile], ['Accept' => 'application/json']);
        $uploadRes->assertCreated()
            ->assertJsonPath('data.disk', 'r2');

        $mediaPath = (string) $uploadRes->json('data.media_path');
        Storage::disk('r2')->assertExists($mediaPath);

        $createRes = $this->postJson('/api/campaigns', [
            'title' => 'Cloud R2 Campaign',
            'media_path' => $mediaPath,
            'budget' => 400,
            'reward_per_view' => 4,
            'payment_method' => 'manual_bank',
            'bank_reference' => 'FT261215R2DISK01',
        ])->assertCreated();

        $campaignId = (int) $createRes->json('data.id');
        Campaign::where('id', $campaignId)->update([
            'status' => CampaignStatus::ACTIVE,
            'remaining_budget' => 400,
        ]);

        Sanctum::actingAs($this->viewer);
        $tokenRes = $this->postJson("/api/campaigns/{$campaignId}/token")->assertOk();
        $streamUrl = (string) $tokenRes->json('data.stream_url');

        $streamRes = $this->get($streamUrl);
        $streamRes->assertRedirectContains('https://r2.example.com/signed/' . $mediaPath);

        // Starting playback returns a direct presigned cloud URL immediately without an extra /token hop
        $startRes = $this->withHeaders(['X-Device-Fingerprint' => str_repeat('a', 64)])
            ->postJson('/api/sessions/start', ['campaign_id' => $campaignId])
            ->assertCreated();
        $this->assertStringStartsWith(
            'https://r2.example.com/signed/' . $mediaPath,
            (string) $startRes->json('data.stream_url')
        );
    }
}
