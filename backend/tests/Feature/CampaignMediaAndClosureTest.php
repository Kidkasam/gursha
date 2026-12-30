<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Actions\DeductCampaignBudgetAction;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\CampaignMedia\Models\CampaignEscrowLedger;
use App\Modules\CampaignMedia\Services\VerifyEtReceiptService;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\CdnTokenSigner;
use App\Shared\ValueObjects\Money;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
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

        $this->advertiser = User::forceCreate([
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

        $this->otherAdvertiser = User::forceCreate([
            'name' => 'Other Advertiser',
            'company_name' => 'Other Co',
            'phone' => '+251922334466',
            'password' => 'password123',
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
            'kyb_status' => 'verified',
            'advertiser_verified_at' => now(),
        ]);

        $this->viewer = User::forceCreate([
            'name' => 'Verified Viewer',
            'phone' => '+251911223344',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $this->admin = User::forceCreate([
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
            ->assertJsonPath('data.campaign_status', CampaignStatus::PENDING_REVIEW->value);

        $campaign = Campaign::findOrFail($campaignId);
        $this->assertEquals(CampaignStatus::PENDING_REVIEW, $campaign->status);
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
                            'currency' => 'ETB',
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
                            'currency' => 'ETB',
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
                            'currency' => 'ETB',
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
                    'currency' => 'ETB',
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
            ->assertJsonPath('queued_for_review', true)
            ->assertJsonPath('requires_manual_approval', false)
            ->assertJsonPath('bank_provider', 'cbe')
            ->assertJsonPath('data.status', CampaignStatus::PENDING_REVIEW->value);

        $campaignId = (int) $autoRes->json('data.id');
        $autoDepositId = (int) $autoRes->json('deposit_id');
        $autoDeposit = CampaignDeposit::findOrFail($autoDepositId);
        $this->assertSame('completed', $autoDeposit->status);
        $this->assertSame('FT261215AUTORCPT1', $autoDeposit->gateway_reference);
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
                && ($request->data()['reference'] ?? null) === 'FT261215AUTORCPT1'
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

    public function test_closed_campaign_cancels_pending_deposits_blocks_late_mutation_and_logs_escrow_ledger(): void
    {
        Notification::fake();

        Sanctum::actingAs($this->advertiser);
        $draftRes = $this->postJson('/api/campaigns', [
            'title' => 'Closed Draft With Pending Deposit',
            'video_url' => 'https://cdn.example.com/draft-close.mp4',
            'budget' => 500,
            'reward_per_view' => 5,
            'payment_method' => 'manual_bank',
            'bank_reference' => 'FT261222DRAFTCLOSE',
        ])->assertCreated();

        $draftCampaign = Campaign::findOrFail((int) $draftRes->json('data.id'));
        $pendingDeposit = CampaignDeposit::findOrFail((int) $draftRes->json('deposit_id'));

        $this->postJson("/api/campaigns/{$draftCampaign->id}/close", [
            'reason' => 'No longer needed',
        ])->assertOk();

        $draftCampaign->refresh();
        $pendingDeposit->refresh();
        $this->assertEquals(CampaignStatus::COMPLETED, $draftCampaign->status);
        $this->assertEquals(0.00, (float) $draftCampaign->budget);
        $this->assertSame('failed', $pendingDeposit->status);

        // Late settlement after closure must hold for manual refund without reopening or mutating budget
        $applied = app(FinalizeCampaignDepositAction::class)->execute($pendingDeposit, 'LATE_REF_999', allowLateClosedWebhook: true);
        $this->assertFalse($applied);
        $draftCampaign->refresh();
        $this->assertEquals(CampaignStatus::COMPLETED, $draftCampaign->status);
        $this->assertEquals(0.00, (float) $draftCampaign->remaining_budget);
        $this->assertDatabaseHas('campaign_escrow_ledgers', [
            'campaign_id' => $draftCampaign->id,
            'type' => CampaignEscrowLedger::TYPE_HOLD_FOR_MANUAL_REFUND,
            'amount' => 500.00,
        ]);

        // Closing funded active campaign creates explicit refund ledger row and blocks releaseReservation & deductBudget
        $funded = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Funded Closure Guard',
            'video_url' => 'https://cdn.example.com/funded-close.mp4',
            'budget' => 400.00,
            'remaining_budget' => 300.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::ACTIVE,
        ]);

        $this->postJson("/api/campaigns/{$funded->id}/close", ['reason' => 'End early'])->assertOk();
        $this->assertDatabaseHas('campaign_escrow_ledgers', [
            'campaign_id' => $funded->id,
            'type' => CampaignEscrowLedger::TYPE_REFUND,
            'amount' => 300.00,
        ]);

        app(CampaignBudgetInterface::class)->releaseReservation($funded->id, Money::fromETB(5.00));
        $this->assertEquals(0.00, (float) $funded->fresh()->remaining_budget);
        $this->assertFalse(app(DeductCampaignBudgetAction::class)->execute($funded->id, Money::fromETB(5.00)));
    }

    public function test_verify_et_blocks_off_origin_status_url_and_non_etb_currency(): void
    {
        config([
            'services.verify_et.enabled' => true,
            'services.verify_et.api_key' => 'verify-et-secret-leak-check',
            'services.verify_et.base_url' => 'https://verify.et/api/verify',
        ]);

        Http::fake([
            'https://verify.et/api/verify*' => Http::response([
                'data' => [
                    'processingStatus' => 'queued',
                ],
                'links' => [
                    'statusUrl' => 'https://attacker.example/steal-key',
                    'pollAfterMs' => 0,
                ],
            ], 202),
            'https://attacker.example/*' => Http::response(['data' => ['verified' => true, 'amount' => 1000]], 200),
        ]);

        $service = app(VerifyEtReceiptService::class);
        $result = $service->verifyReceipt('FT261222SSRF01', Money::fromETB(500.00), 'cbe');
        $this->assertFalse($result['verified']);

        Http::assertNotSent(fn ($req) => str_contains($req->url(), 'attacker.example'));
    }

    public function test_verify_et_rejects_non_etb_currency_responses(): void
    {
        config([
            'services.verify_et.enabled' => true,
            'services.verify_et.api_key' => 'verify-et-secret-leak-check',
            'services.verify_et.base_url' => 'https://verify.et/api/verify',
        ]);

        Http::fake([
            'https://verify.et/api/verify*' => Http::response([
                'data' => [
                    'verified' => true,
                    'status' => 'settled',
                    'amount' => 500,
                    'currency' => 'USD',
                ],
            ], 200),
        ]);

        $currencyRes = app(VerifyEtReceiptService::class)->verifyReceipt('FT261222USD01', Money::fromETB(500.00), 'cbe');
        $this->assertFalse($currencyRes['verified']);
        $this->assertSame('currency_mismatch', $currencyRes['status']);
    }

    public function test_campaign_creation_idempotency_key_limits_and_content_guessed_upload_extension(): void
    {
        Sanctum::actingAs($this->advertiser);

        // 1. Oversized Idempotency-Key (>128 chars) is rejected safely
        $this->withHeaders(['Idempotency-Key' => str_repeat('a', 129)])
            ->postJson('/api/campaigns', [
                'title' => 'Overlong Key Campaign',
                'video_url' => 'https://cdn.example.com/ad.mp4',
                'budget' => 100,
                'reward_per_view' => 2.0,
            ])->assertStatus(422);

        // 2. Valid Idempotency-Key deduplicates identical campaign creates & rejects payload mutation
        $first = $this->withHeaders(['Idempotency-Key' => 'camp-create-idem-01'])
            ->postJson('/api/campaigns', [
                'title' => 'Idempotent Campaign',
                'video_url' => 'https://cdn.example.com/idem.mp4',
                'budget' => 200,
                'reward_per_view' => 2.0,
            ])->assertCreated();

        $second = $this->withHeaders(['Idempotency-Key' => 'camp-create-idem-01'])
            ->postJson('/api/campaigns', [
                'title' => 'Idempotent Campaign',
                'video_url' => 'https://cdn.example.com/idem.mp4',
                'budget' => 200,
                'reward_per_view' => 2.0,
            ])->assertCreated()
            ->assertHeader('X-Cache-Lookup', 'HIT-IDEMPOTENT');

        $this->assertSame($first->json('data.id'), $second->json('data.id'));

        $this->withHeaders(['Idempotency-Key' => 'camp-create-idem-01'])
            ->postJson('/api/campaigns', [
                'title' => 'Different Campaign',
                'video_url' => 'https://cdn.example.com/idem2.mp4',
                'budget' => 200,
                'reward_per_view' => 2.0,
            ])->assertStatus(422);

        // 3. Valid WebM container bytes disguised with `.mp4` filename resolves to `.webm` via guessExtension()
        Storage::fake('local');
        config(['filesystems.media_disk' => 'local']);
        $webmBytes = (string) hex2bin('1a45dfa3a34286810142f7810142f2810442f381084282847765626d4287810442858102');
        $disguised = UploadedFile::fake()->createWithContent('spoofed-ext.mp4', $webmBytes . str_repeat("\0", 64));

        $uploadRes = $this->post('/api/campaigns/media', ['video' => $disguised], ['Accept' => 'application/json'])
            ->assertCreated();
        $this->assertStringEndsWith('.webm', (string) $uploadRes->json('data.media_path'));
    }

    public function test_manual_bank_deposit_enforces_case_insensitive_database_uniqueness(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'CI Bank Ref Guard',
            'video_url' => 'https://cdn.example.com/ci.mp4',
            'budget' => 200,
            'remaining_budget' => 0,
            'reward_per_view' => 2.0,
            'status' => CampaignStatus::DRAFT,
        ]);

        CampaignDeposit::create([
            'campaign_id' => $campaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'BANK-DEP-CI-1',
            'amount' => 200,
            'gateway' => 'manual_bank',
            'gateway_reference' => 'FT261222MIXEDCASE',
            'status' => 'pending',
        ]);

        $this->expectException(QueryException::class);
        CampaignDeposit::create([
            'campaign_id' => $campaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'BANK-DEP-CI-2',
            'amount' => 200,
            'gateway' => 'manual_bank',
            'gateway_reference' => 'ft261222mixedcase',
            'status' => 'pending',
        ]);
    }

    public function test_finalize_deposit_outcome_distinguishes_already_completed_vs_closed_campaign_webhook(): void
    {
        $chapaSecret = 'test_chapa_outcome_secret_123';
        config(['services.chapa.webhook_secret' => $chapaSecret]);

        // 1. Direct already_completed race returns OUTCOME_ALREADY_COMPLETED and webhook reports already finalized
        $activeCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Already Completed Outcome Campaign',
            'video_url' => 'https://cdn.example.com/ok.mp4',
            'budget' => 500.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
        ]);

        $completedDeposit = CampaignDeposit::create([
            'campaign_id' => $activeCampaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'DEP-OUTCOME-OK-1',
            'amount' => 500.00,
            'currency' => 'ETB',
            'gateway' => 'chapa',
            'status' => 'pending',
        ]);

        $finalizer = app(FinalizeCampaignDepositAction::class);
        $this->assertSame(
            FinalizeCampaignDepositAction::OUTCOME_APPLIED,
            $finalizer->executeWithOutcome($completedDeposit, 'CHAPA_OUTCOME_1')
        );
        $this->assertSame(
            FinalizeCampaignDepositAction::OUTCOME_ALREADY_COMPLETED,
            $finalizer->executeWithOutcome($completedDeposit, 'CHAPA_OUTCOME_1')
        );

        // Simulate stale model passed directly into webhook controller before refresh sees status=completed
        $staleDeposit = CampaignDeposit::findOrFail($completedDeposit->id);
        $staleDeposit->status = 'pending';
        $payloadOk = (string) json_encode([
            'tx_ref' => 'DEP-OUTCOME-OK-1',
            'status' => 'success',
            'amount' => 500.00,
            'currency' => 'ETB',
            'data' => ['id' => 'CHAPA_OUTCOME_1'],
        ]);
        $sigOk = hash_hmac('sha256', $payloadOk, $chapaSecret);

        $this->call(
            'POST',
            '/api/campaigns/webhooks/deposit/chapa',
            [],
            [],
            [],
            ['HTTP_X_CHAPA_SIGNATURE' => $sigOk, 'CONTENT_TYPE' => 'application/json'],
            $payloadOk
        )->assertOk()
            ->assertJson(['message' => 'Deposit already finalized.']);

        // 2. Closed campaign returns OUTCOME_HELD_FOR_MANUAL_REFUND and webhook responds accordingly
        $closedCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Closed Late Deposit Campaign',
            'video_url' => 'https://cdn.example.com/closed-late.mp4',
            'budget' => 500.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::COMPLETED,
            'closed_at' => now(),
        ]);

        CampaignDeposit::create([
            'campaign_id' => $closedCampaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'DEP-OUTCOME-CLOSED-1',
            'amount' => 500.00,
            'currency' => 'ETB',
            'gateway' => 'chapa',
            'status' => 'failed',
        ]);

        $payloadClosed = (string) json_encode([
            'tx_ref' => 'DEP-OUTCOME-CLOSED-1',
            'status' => 'success',
            'amount' => 500.00,
            'currency' => 'ETB',
            'data' => ['id' => 'CHAPA_LATE_99'],
        ]);
        $sigClosed = hash_hmac('sha256', $payloadClosed, $chapaSecret);

        $this->call(
            'POST',
            '/api/campaigns/webhooks/deposit/chapa',
            [],
            [],
            [],
            ['HTTP_X_CHAPA_SIGNATURE' => $sigClosed, 'CONTENT_TYPE' => 'application/json'],
            $payloadClosed
        )->assertOk()
            ->assertJson(['message' => 'Deposit recorded for manual refund because the campaign is already closed.']);
    }

    public function test_deposit_unique_index_migration_preflight_throws_clear_error_on_legacy_duplicates(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Legacy Dup Preflight Campaign',
            'video_url' => 'https://cdn.example.com/dup-preflight.mp4',
            'budget' => 200,
            'remaining_budget' => 0,
            'reward_per_view' => 2.0,
            'status' => CampaignStatus::DRAFT,
        ]);

        $migration = require app_path('Modules/CampaignMedia/Database/Migrations/2026_12_22_000004_add_case_insensitive_bank_ref_index_to_campaign_deposits_table.php');
        $canonicalMigration = require app_path('Modules/CampaignMedia/Database/Migrations/2026_12_30_000001_add_canonical_gateway_reference_to_campaign_deposits_table.php');
        $canonicalMigration->down();
        $migration->down();

        try {
            $firstId = (int) DB::table('campaign_deposits')->insertGetId([
                'campaign_id' => $campaign->id,
                'advertiser_id' => $this->advertiser->id,
                'reference' => 'BANK-PREFLIGHT-1',
                'amount' => 200,
                'gateway' => 'manual_bank',
                'gateway_reference' => 'FT261222PREFLIGHT',
                'status' => 'pending',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $secondId = (int) DB::table('campaign_deposits')->insertGetId([
                'campaign_id' => $campaign->id,
                'advertiser_id' => $this->advertiser->id,
                'reference' => 'BANK-PREFLIGHT-2',
                'amount' => 200,
                'gateway' => 'manual_bank',
                'gateway_reference' => 'ft261222preflight',
                'status' => 'pending',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $this->expectException(\RuntimeException::class);
            $this->expectExceptionMessage("manual_bank:FT261222PREFLIGHT => ids [{$firstId}, {$secondId}]");
            $migration->up();
        } finally {
            DB::table('campaign_deposits')
                ->whereIn('reference', ['BANK-PREFLIGHT-1', 'BANK-PREFLIGHT-2'])
                ->delete();
            $migration->up();
            $canonicalMigration->up();
        }
    }

    public function test_campaign_upload_handles_ini_size_limit_and_storage_errors_cleanly(): void
    {
        Sanctum::actingAs($this->advertiser);

        // Simulated PHP UPLOAD_ERR_INI_SIZE upload returns HTTP 413 JSON with video error field
        $tmpPath = tempnam(sys_get_temp_dir(), 'gursha_ini_err_');
        $this->assertNotFalse($tmpPath);
        file_put_contents($tmpPath, 'dummy');

        try {
            $oversizedFile = new UploadedFile(
                $tmpPath,
                'oversized.mp4',
                'video/mp4',
                UPLOAD_ERR_INI_SIZE,
                true
            );

            $this->post('/api/campaigns/media', ['video' => $oversizedFile], ['Accept' => 'application/json'])
                ->assertStatus(413)
                ->assertJsonValidationErrors(['video']);
        } finally {
            @unlink($tmpPath);
        }

        // Simulated storage outage returns clean JSON 500 rather than leaking uncaught Flysystem errors
        $mp4Header = (string) hex2bin('000000146674797069736f6d0000020069736f6d') . pack('N', 24) . 'mdat' . str_repeat('a', 16);
        $validVideo = UploadedFile::fake()->createWithContent('spot.mp4', $mp4Header);

        $mockDisk = \Mockery::mock();
        $mockDisk->shouldReceive('putFileAs')->once()->andThrow(new \RuntimeException('B2 object store timeout'));
        Storage::shouldReceive('disk')->with('local')->andReturn($mockDisk);

        $this->post('/api/campaigns/media', ['video' => $validVideo], ['Accept' => 'application/json'])
            ->assertStatus(500)
            ->assertJson([
                'message' => 'Video storage could not complete the upload. Please retry or use an HTTPS Stream URL.',
            ]);
    }

    public function test_finalize_deposit_refuses_failed_or_rejected_deposit_and_admin_approve_returns_422(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Rejected Deposit Guard',
            'video_url' => 'https://cdn.example.com/rejected-deposit.mp4',
            'budget' => 500.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
        ]);

        $deposit = CampaignDeposit::create([
            'campaign_id' => $campaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'DEP-FAILED-LOCK-01',
            'amount' => 500.00,
            'gateway' => 'manual_bank',
            'gateway_reference' => 'FT_FAILED_LOCK_01',
            'status' => 'failed',
            'verified_at' => now(),
        ]);

        $outcome = app(FinalizeCampaignDepositAction::class)->executeWithOutcome($deposit, 'FT_LATE_LOCK_01');
        $this->assertSame(FinalizeCampaignDepositAction::OUTCOME_FAILED_OR_CANCELLED, $outcome);

        $campaign->refresh();
        $this->assertEquals(CampaignStatus::DRAFT, $campaign->status);
        $this->assertEquals(0.00, (float) $campaign->remaining_budget);

        Sanctum::actingAs($this->admin);
        $this->postJson("/api/campaigns/admin/deposits/{$deposit->id}/approve")
            ->assertStatus(422);
    }

    public function test_prune_orphan_campaign_media_deletes_only_stale_unreferenced_videos(): void
    {
        Storage::fake('local');

        $referencedPath = "campaign-videos/{$this->advertiser->id}/referenced-spot.mp4";
        $recentOrphanPath = "campaign-videos/{$this->advertiser->id}/recent-orphan.mp4";
        $staleOrphanPath = "campaign-videos/{$this->advertiser->id}/stale-orphan.mp4";

        Storage::disk('local')->put($referencedPath, 'referenced-bytes');
        Storage::disk('local')->put($recentOrphanPath, 'recent-bytes');
        Storage::disk('local')->put($staleOrphanPath, 'stale-bytes');

        Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Active Media Reference',
            'video_url' => '/api/campaigns/1/stream',
            'media_path' => $referencedPath,
            'budget' => 250.00,
            'remaining_budget' => 250.00,
            'reward_per_view' => 2.50,
            'status' => CampaignStatus::ACTIVE,
        ]);

        $oldMtime = now()->subHours(48)->getTimestamp();
        touch(Storage::disk('local')->path($referencedPath), $oldMtime);
        touch(Storage::disk('local')->path($staleOrphanPath), $oldMtime);

        $this->artisan('campaigns:prune-orphan-media --dry-run')
            ->assertSuccessful();

        Storage::disk('local')->assertExists($staleOrphanPath);

        $this->artisan('campaigns:prune-orphan-media')
            ->assertSuccessful();

        Storage::disk('local')->assertMissing($staleOrphanPath);
        Storage::disk('local')->assertExists($referencedPath);
        Storage::disk('local')->assertExists($recentOrphanPath);
    }

    public function test_video_stream_handles_malformed_empty_range_header_cleanly(): void
    {
        Storage::fake('local');

        $mediaPath = "campaign-videos/{$this->advertiser->id}/range-check.mp4";
        $payload = str_repeat('0123456789ABCDEF', 4);
        Storage::disk('local')->put($mediaPath, $payload);

        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Byte Range Guard Ad',
            'video_url' => '/api/campaigns/stream',
            'media_path' => $mediaPath,
            'budget' => 200.00,
            'remaining_budget' => 200.00,
            'reward_per_view' => 2.00,
            'status' => CampaignStatus::ACTIVE,
        ]);

        $token = app(CdnTokenSigner::class)->signLocalStream($campaign->id, $this->viewer->id);
        $size = strlen($payload);

        $this->withHeaders(['Range' => 'bytes=-'])
            ->get("/api/campaigns/{$campaign->id}/stream?token={$token}")
            ->assertStatus(416)
            ->assertHeader('Content-Range', "bytes */{$size}");

        $this->withHeaders(['Range' => 'bytes=0-7'])
            ->get("/api/campaigns/{$campaign->id}/stream?token={$token}")
            ->assertStatus(206)
            ->assertHeader('Content-Range', "bytes 0-7/{$size}");
    }

    public function test_budget_bounds_verify_et_prod_account_guard_and_admin_read_throttles(): void
    {
        Sanctum::actingAs($this->advertiser);

        $this->postJson('/api/campaigns', [
            'title' => 'Overflow Budget',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 99999999999,
            'reward_per_view' => 5,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['budget']);

        $this->postJson('/api/campaigns', [
            'title' => 'Sub-Santim Reward',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 100.123,
            'reward_per_view' => 100001,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['budget', 'reward_per_view']);

        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Top Up Bounds Campaign',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 200.00,
            'remaining_budget' => 200.00,
            'reward_per_view' => 2.00,
            'status' => CampaignStatus::ACTIVE,
        ]);

        $this->withHeaders(['Idempotency-Key' => 'topup-overflow-01'])
            ->postJson('/api/campaigns/top-up', [
                'campaign_id' => $campaign->id,
                'amount' => 99999999999,
            ])->assertStatus(422)
            ->assertJsonValidationErrors(['amount']);

        // verify.et fails closed in production when expected_account is missing
        config([
            'services.verify_et.enabled' => true,
            'services.verify_et.api_key' => 'verify-key-prod',
            'services.verify_et.expected_account' => '',
        ]);
        Http::fake([
            'https://verify.et/api/verify*' => Http::response([
                'verified' => true,
                'data' => ['status' => 'success', 'amount' => 500, 'currency' => 'ETB'],
            ], 200),
        ]);

        app()->detectEnvironment(fn () => 'production');
        try {
            $result = app(VerifyEtReceiptService::class)->verifyReceipt('FT261230PROD01', Money::fromETB(500.00), 'cbe');
            $this->assertFalse($result['verified']);
            $this->assertSame('pending_manual', $result['status']);
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }

        // Admin read routes expose throttle headers
        Sanctum::actingAs($this->admin);
        $this->getJson('/api/payouts/admin/queue')
            ->assertOk()
            ->assertHeader('X-RateLimit-Limit', '30');
        $this->getJson('/api/analytics/admin/overview')
            ->assertOk()
            ->assertHeader('X-RateLimit-Limit', '30');
        $this->getJson('/api/analytics/admin/snapshots')
            ->assertOk()
            ->assertHeader('X-RateLimit-Limit', '30');
    }

    public function test_stream_token_expires_in_10_minutes_and_revokes_on_pause_or_suspension(): void
    {
        Storage::fake('local');

        $mediaPath = "campaign-videos/{$this->advertiser->id}/revocation-check.mp4";
        Storage::disk('local')->put($mediaPath, 'video-bytes-for-stream-check');

        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Stream Revocation Ad',
            'video_url' => '/api/campaigns/stream',
            'media_path' => $mediaPath,
            'budget' => 200.00,
            'remaining_budget' => 200.00,
            'reward_per_view' => 2.00,
            'status' => CampaignStatus::ACTIVE,
        ]);

        Sanctum::actingAs($this->viewer);
        $tokenRes = $this->postJson("/api/campaigns/{$campaign->id}/token")
            ->assertOk()
            ->assertJsonPath('data.expires_in', 600);

        $streamUrl = (string) $tokenRes->json('data.stream_url');
        $this->get($streamUrl)->assertOk();

        // Pausing campaign revokes viewer stream access immediately; owner can still preview
        $campaign->update(['status' => CampaignStatus::PAUSED]);
        $this->get($streamUrl)->assertStatus(403);

        $ownerToken = app(CdnTokenSigner::class)->signLocalStream($campaign->id, $this->advertiser->id, 600);
        $this->get("/api/campaigns/{$campaign->id}/stream?token={$ownerToken}")->assertOk();

        // Suspending viewer revokes even while campaign is active again
        $campaign->update(['status' => CampaignStatus::ACTIVE]);
        $this->viewer->forceFill(['suspended_at' => now()])->save();
        $this->get($streamUrl)->assertStatus(403);
    }

    public function test_manual_bank_canonical_reference_blocks_punctuation_duplicates_and_settled_ref_collision(): void
    {
        Sanctum::actingAs($this->advertiser);

        $firstRes = $this->postJson('/api/campaigns', [
            'title' => 'Canonical Ref Primary',
            'video_url' => 'https://cdn.example.com/ref1.mp4',
            'budget' => 500,
            'reward_per_view' => 5,
            'payment_method' => 'manual_bank',
            'bank_provider' => 'cbe',
            'bank_reference' => 'FT123456',
        ])->assertCreated();

        $firstDeposit = CampaignDeposit::findOrFail((int) $firstRes->json('deposit_id'));
        $this->assertSame('FT123456', $firstDeposit->canonical_gateway_reference);

        // Punctuation variants with different casing or bank_provider must be rejected
        foreach ([['FT-123456', 'telebirr'], ['ft_123456', 'dashen'], ['------', 'cbe']] as [$badRef, $provider]) {
            $this->postJson('/api/campaigns', [
                'title' => 'Canonical Ref Dup',
                'video_url' => 'https://cdn.example.com/ref-dup.mp4',
                'budget' => 500,
                'reward_per_view' => 5,
                'payment_method' => 'manual_bank',
                'bank_provider' => $provider,
                'bank_reference' => $badRef,
            ])->assertStatus(422);
        }

        // Complete the first deposit, then test verify.et returning that same canonical settled reference for a distinct input
        $firstDeposit->update(['status' => 'completed', 'completed_at' => now()]);

        config([
            'services.verify_et.enabled' => true,
            'services.verify_et.api_key' => 'verify-et-dup-key',
            'services.verify_et.base_url' => 'https://verify.et',
            'services.verify_et.expected_account' => '1000123456789',
        ]);
        Http::fake([
            'https://verify.et/api/verify*' => Http::response([
                'data' => [
                    'reference' => 'FT-123-456',
                    'status' => 'success',
                    'verified' => true,
                    'amount' => 500.00,
                    'currency' => 'ETB',
                    'receiverAccount' => '1****6789',
                ],
            ], 200),
        ]);

        $secondRes = $this->postJson('/api/campaigns', [
            'title' => 'VerifyEt Settled Ref Collision',
            'video_url' => 'https://cdn.example.com/ref2.mp4',
            'budget' => 500,
            'reward_per_view' => 5,
            'payment_method' => 'manual_bank',
            'bank_provider' => 'cbe',
            'bank_reference' => 'ALT_REF-999888',
        ])->assertCreated()
            ->assertJsonPath('verified_via_api', false)
            ->assertJsonPath('verification_status', 'duplicate_reference');

        Http::assertSent(fn ($req) => ($req->data()['reference'] ?? null) === 'ALTREF999888');
        $this->assertSame('pending', CampaignDeposit::findOrFail((int) $secondRes->json('deposit_id'))->status);
    }

    public function test_chapa_and_verify_et_fail_closed_on_missing_currency_and_weak_masked_accounts(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Currency And Mask Guard',
            'video_url' => 'https://cdn.example.com/guard.mp4',
            'budget' => 500,
            'remaining_budget' => 0,
            'reward_per_view' => 5,
            'status' => CampaignStatus::DRAFT,
        ]);
        $deposit = CampaignDeposit::create([
            'campaign_id' => $campaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'CHAPA-MISSING-CURR-1',
            'amount' => 500,
            'gateway' => 'chapa',
            'status' => 'pending',
            'checkout_url' => 'https://checkout.chapa.co/checkout/payment/live_1',
        ]);

        config([
            'services.chapa.secret_key' => 'CHASECK_TEST-live-guard',
            'services.chapa.base_url' => 'https://api.chapa.co/v1',
            'services.chapa.force_http_in_tests' => true,
        ]);

        Http::fake([
            'https://api.chapa.co/v1/transaction/verify/*' => Http::sequence()
                ->push(['status' => 'success', 'data' => ['status' => 'success', 'amount' => 500]], 200)
                ->push(['status' => 'success', 'data' => ['status' => 'success', 'amount' => 500, 'currency' => 'USD']], 200),
        ]);

        Sanctum::actingAs($this->advertiser);
        $this->postJson("/api/campaigns/deposits/{$deposit->reference}/verify")
            ->assertStatus(422)
            ->assertJsonPath('status', 'currency_mismatch');
        $this->postJson("/api/campaigns/deposits/{$deposit->reference}/verify")
            ->assertStatus(422)
            ->assertJsonPath('status', 'currency_mismatch');

        config([
            'services.verify_et.enabled' => true,
            'services.verify_et.api_key' => 'verify-et-mask-key',
            'services.verify_et.base_url' => 'https://verify.et',
            'services.verify_et.expected_account' => '1000123457441,251911220897',
        ]);

        Http::fake([
            'https://verify.et/api/verify*' => Http::sequence()
                ->push(['data' => ['verified' => true, 'status' => 'success', 'amount' => 500]], 200)
                ->push(['data' => ['verified' => true, 'status' => 'success', 'amount' => 500, 'currency' => 'ETB', 'receiverAccount' => '****7441']], 200)
                ->push(['data' => ['verified' => true, 'status' => 'success', 'amount' => 500, 'currency' => 'ETB', 'receiverAccount' => '1****7441']], 200)
                ->push(['data' => ['verified' => true, 'status' => 'success', 'amount' => 500, 'currency' => 'ETB', 'receiverAccount' => '2519****0897']], 200),
        ]);

        $svc = app(VerifyEtReceiptService::class);
        $missingCurr = $svc->verifyReceipt('FT261230NOCURR', Money::fromETB(500.00), 'cbe');
        $this->assertFalse($missingCurr['verified']);
        $this->assertSame('pending_manual', $missingCurr['status']);

        $weakMask = $svc->verifyReceipt('FT261230MASK01', Money::fromETB(500.00), 'cbe');
        $this->assertFalse($weakMask['verified']);
        $this->assertSame('account_mismatch', $weakMask['status']);

        $cbeStrongMask = $svc->verifyReceipt('FT261230MASK02', Money::fromETB(500.00), 'cbe');
        $this->assertTrue($cbeStrongMask['verified']);

        $telebirrStrongMask = $svc->verifyReceipt('TB261230MASK03', Money::fromETB(500.00), 'telebirr');
        $this->assertTrue($telebirrStrongMask['verified']);
    }

    public function test_campaign_video_url_rejects_userinfo_and_obfuscated_or_ipv4_mapped_ips(): void
    {
        Sanctum::actingAs($this->advertiser);

        $blockedUrls = [
            'https://user:pass@cdn.example.com/ad.mp4',
            'https://2130706433/ad.mp4',
            'https://0x7f000001/ad.mp4',
            'https://0177.0.0.1/ad.mp4',
            'https://[::ffff:127.0.0.1]/ad.mp4',
        ];

        foreach ($blockedUrls as $url) {
            $this->postJson('/api/campaigns', [
                'title' => 'Unsafe Video URL',
                'video_url' => $url,
                'budget' => 100,
                'reward_per_view' => 2,
            ])->assertStatus(422)
                ->assertJsonValidationErrors(['video_url']);
        }
    }
}
