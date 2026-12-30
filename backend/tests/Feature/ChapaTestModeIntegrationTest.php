<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\CampaignMedia\Services\ChapaCheckoutService;
use App\Modules\PayoutDisbursement\Actions\DisburseTelebirrPayoutAction;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Services\CdnTokenSigner;
use App\Shared\ValueObjects\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ChapaTestModeIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $advertiser;

    private User $otherAdvertiser;

    private User $viewer;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();

        config([
            'services.chapa.secret_key' => 'CHASECK_TEST-mock-sandbox-key-123',
            'services.chapa.base_url' => 'https://api.chapa.co/v1',
            'services.chapa.frontend_url' => 'http://localhost:4173',
            'services.chapa.force_http_in_tests' => true,
            'services.chapa.test_transfer_status' => 'success',
            'services.santimpay.token' => null,
        ]);

        $this->advertiser = User::forceCreate([
            'name' => 'Tomoca Coffee',
            'phone' => '0922334455',
            'password' => 'password123',
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
            'kyb_status' => 'verified',
            'advertiser_verified_at' => now(),
        ]);

        $this->otherAdvertiser = User::forceCreate([
            'name' => 'Other Brand',
            'phone' => '0922334466',
            'password' => 'password123',
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
            'kyb_status' => 'verified',
            'advertiser_verified_at' => now(),
        ]);

        $this->viewer = User::forceCreate([
            'name' => 'Abebe Viewer',
            'phone' => '0911223344',
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
    }

    public function test_campaign_create_uses_live_chapa_initialize_and_verify_activates_campaign(): void
    {
        Http::fake([
            'https://api.chapa.co/v1/transaction/initialize' => Http::response([
                'message' => 'Hosted Link',
                'status' => 'success',
                'data' => [
                    'checkout_url' => 'https://checkout.chapa.co/checkout/payment/test_abc123',
                ],
            ], 200),
            'https://api.chapa.co/v1/transaction/verify/*' => Http::response([
                'message' => 'Payment details',
                'status' => 'success',
                'data' => [
                    'amount' => 1000,
                    'currency' => 'ETB',
                    'status' => 'success',
                    'reference' => 'CHAPA_TEST_REF_999',
                ],
            ], 200),
        ]);

        $createRes = $this->actingAs($this->advertiser)->postJson('/api/campaigns', [
            'title' => 'Chapa Sandbox Ad',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 1000.00,
            'reward_per_view' => 5.00,
            'quiz_question' => 'What is our roast style?',
            'quiz_options' => ['Dark', 'Medium', 'Light'],
            'quiz_correct_option' => 'Dark',
        ]);

        $createRes->assertStatus(201)
            ->assertJson([
                'checkout_url' => 'https://checkout.chapa.co/checkout/payment/test_abc123',
                'is_mock' => false,
            ]);

        $depositRef = $createRes->json('deposit_reference');
        $campaignId = $createRes->json('data.id');

        Http::assertSent(function ($request) use ($depositRef) {
            return str_contains($request->url(), '/transaction/initialize')
                && ($request['tx_ref'] ?? '') === $depositRef
                && str_starts_with((string) ($request['return_url'] ?? ''), 'http://localhost:4173/advertiser');
        });

        // Another advertiser cannot verify this deposit
        $this->actingAs($this->otherAdvertiser)
            ->postJson("/api/campaigns/deposits/{$depositRef}/verify")
            ->assertStatus(403);

        // Owner verifies after checkout -> funds escrow and queues new campaign for admin review
        $verifyRes = $this->actingAs($this->advertiser)
            ->postJson("/api/campaigns/deposits/{$depositRef}/verify");

        $verifyRes->assertOk()
            ->assertJson([
                'already_completed' => false,
                'queued_for_review' => true,
                'data' => [
                    'id' => $campaignId,
                    'status' => CampaignStatus::PENDING_REVIEW->value,
                    'remaining_budget' => 1000.0,
                ],
            ]);

        // Repeating verify is idempotent and does not double-credit budget
        $this->actingAs($this->advertiser)
            ->postJson("/api/campaigns/deposits/{$depositRef}/verify")
            ->assertOk()
            ->assertJson([
                'already_completed' => true,
                'data' => [
                    'remaining_budget' => 1000.0,
                ],
            ]);
    }

    public function test_unpaid_chapa_deposit_returns_422_and_keeps_campaign_draft(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Unpaid Sandbox Ad',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 500.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
            'started_at' => now(),
        ]);

        $deposit = CampaignDeposit::create([
            'campaign_id' => $campaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'CAMP-DEP-UNPAID-1',
            'amount' => 500.00,
            'gateway' => 'chapa',
            'status' => 'pending',
            'checkout_url' => 'https://checkout.chapa.co/checkout/payment/pending_1',
        ]);

        Http::fake([
            'https://api.chapa.co/v1/transaction/verify/*' => Http::response([
                'status' => 'failed',
                'data' => ['status' => 'pending'],
            ], 200),
        ]);

        $this->actingAs($this->advertiser)
            ->postJson("/api/campaigns/deposits/{$deposit->reference}/verify")
            ->assertStatus(422);

        $campaign->refresh();
        $this->assertEquals(CampaignStatus::DRAFT, $campaign->status);
        $this->assertEquals(0.00, (float) $campaign->remaining_budget);
    }

    public function test_telebirr_payout_falls_back_to_chapa_test_mode_and_resolves_bank_code(): void
    {
        Http::fake([
            'https://api.chapa.co/v1/banks' => Http::response([
                'message' => 'Banks retrieved',
                'data' => [
                    ['id' => 855, 'name' => 'telebirr', 'slug' => 'telebirr'],
                    ['id' => 128, 'name' => 'Commercial Bank of Ethiopia', 'slug' => 'cbe'],
                ],
            ], 200),
            'https://api.chapa.co/v1/transfers' => Http::response([
                'message' => 'Transfer queued',
                'status' => 'success',
                'data' => ['reference' => 'CHAPA_WD_TEST_855'],
            ], 200),
        ]);

        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->viewer->id,
            'amount' => 150.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '0911223344',
            'reference' => 'WD-CHAPA-TELEBIRR-1',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        $ok = app(DisburseTelebirrPayoutAction::class)->execute($withdrawal);

        $this->assertTrue($ok);
        $withdrawal->refresh();
        $this->assertEquals(WithdrawalStatus::COMPLETED, $withdrawal->status);
        $this->assertSame('CHAPA_WD_TEST_855', $withdrawal->gateway_reference);

        Http::assertSent(function ($request) {
            return str_contains($request->url(), '/transfers')
                && ($request['bank_code'] ?? '') === '855'
                && ($request['status'] ?? '') === 'success'
                && ($request['account_number'] ?? '') === '0911223344';
        });
    }

    public function test_production_forbids_chapa_mock_checkout_and_mock_cdn_token(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Prod Guard Campaign',
            'video_url' => 'https://cdn.example.com/ad.mp4',
            'budget' => 500.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
            'started_at' => now(),
        ]);

        app()->detectEnvironment(fn () => 'production');
        try {
            config(['services.chapa.secret_key' => '']);
            config(['services.cloudflare.stream_private_key' => '']);

            try {
                app(ChapaCheckoutService::class)->initializeDeposit($campaign, $this->advertiser, Money::fromETB(100));
                $this->fail('Expected RuntimeException for blank Chapa secret in production');
            } catch (\RuntimeException $e) {
                $this->assertStringContainsString('CHAPA_SECRET_KEY', $e->getMessage());
            }

            try {
                app(CdnTokenSigner::class)->sign($campaign->video_url);
                $this->fail('Expected RuntimeException for blank Cloudflare Stream key in production');
            } catch (\RuntimeException $e) {
                $this->assertStringContainsString('CLOUDFLARE_STREAM_PRIVATE_KEY', $e->getMessage());
            }
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }

    public function test_campaign_creation_blocks_insecure_or_internal_ssrf_video_urls(): void
    {
        Sanctum::actingAs($this->advertiser);

        foreach ([
            'http://example.com/ad.mp4',
            'https://127.0.0.1/internal.mp4',
            'https://169.254.169.254/latest/meta-data',
        ] as $unsafeUrl) {
            $this->postJson('/api/campaigns', [
                'title' => 'Unsafe URL Campaign',
                'video_url' => $unsafeUrl,
                'budget' => 100.00,
                'reward_per_view' => 5.00,
            ])->assertStatus(422)
                ->assertJsonValidationErrors(['video_url']);
        }
    }

    public function test_playback_token_controller_checks_eligibility_and_deposit_webhook_rejects_unknown_gateway(): void
    {
        $draftCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Draft Ad',
            'video_url' => 'https://cdn.example.com/draft.mp4',
            'budget' => 500.00,
            'remaining_budget' => 500.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
            'started_at' => now(),
        ]);

        Sanctum::actingAs($this->viewer);
        $this->postJson("/api/campaigns/{$draftCampaign->id}/token")->assertStatus(403);

        $draftCampaign->update(['status' => CampaignStatus::ACTIVE]);
        $this->postJson("/api/campaigns/{$draftCampaign->id}/token")
            ->assertOk()
            ->assertJsonPath('data.campaign_id', $draftCampaign->id);

        $this->postJson('/api/campaigns/webhooks/deposit/unknown', [
            'tx_ref' => 'DEP-1',
            'status' => 'success',
        ])->assertStatus(404);
    }

    public function test_chapa_global_test_mode_omits_http_callbacks_and_disburses_cleanly(): void
    {
        config([
            'services.chapa.secret_key' => 'CHAPA_TEST_PRIV_global-mock-123',
            'services.chapa.base_url' => 'https://api.chapa.global/v1',
            'services.chapa.frontend_url' => 'http://localhost:5180',
            'services.chapa.force_http_in_tests' => true,
        ]);

        Http::fake([
            'https://api.chapa.global/v1/transaction/initialize' => Http::response([
                'status' => 'success',
                'message' => 'Payment initiated successfully',
                'data' => [
                    'checkout_url' => 'https://checkout.chapa.global/test/payment/hosted/TEST123',
                ],
            ], 200),
            'https://api.chapa.global/v1/banks' => Http::response([
                'status' => 'success',
                'message' => 'Banks retrieved successfully',
                'data' => [
                    ['id' => 901, 'name' => 'Link', 'slug' => 'link'],
                ],
            ], 200),
            'https://api.chapa.global/v1/transfers' => Http::response([
                'status' => 'success',
                'message' => 'Transfer queued',
                'data' => ['reference' => 'CHAPA_GLOBAL_WD_901'],
            ], 200),
        ]);

        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Global Test Ad',
            'video_url' => 'https://cdn.example.com/ad.mp4',
            'budget' => 500.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
            'started_at' => now(),
        ]);

        $deposit = app(ChapaCheckoutService::class)->initializeDeposit($campaign, $this->advertiser, Money::fromETB(500));

        $this->assertSame('https://checkout.chapa.global/test/payment/hosted/TEST123', $deposit->checkout_url);

        Http::assertSent(function ($request) {
            return $request->url() === 'https://api.chapa.global/v1/transaction/initialize'
                && ! array_key_exists('callback_url', $request->data())
                && ! array_key_exists('return_url', $request->data());
        });

        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->viewer->id,
            'amount' => 150.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '0911223344',
            'reference' => 'WD-CHAPA-GLOBAL-1',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        $ok = app(DisburseTelebirrPayoutAction::class)->execute($withdrawal);
        $this->assertTrue($ok);

        Http::assertSent(function ($request) {
            return $request->url() === 'https://api.chapa.global/v1/transfers'
                && ($request['bank_code'] ?? '') === '901'
                && ($request['status'] ?? '') === 'success';
        });
    }

    public function test_viewer_cannot_watch_unpaid_draft_and_admin_cannot_blindly_approve_unpaid_chapa_until_paid(): void
    {
        $admin = User::forceCreate([
            'name' => 'Test Admin',
            'phone' => '0933998877',
            'password' => 'password123',
            'role' => UserRole::ADMIN,
            'phone_verified_at' => now(),
        ]);

        Http::fake([
            'https://api.chapa.co/v1/transaction/initialize' => Http::response([
                'status' => 'success',
                'data' => ['checkout_url' => 'https://checkout.chapa.co/checkout/payment/test_unpaid_first'],
            ], 200),
            'https://api.chapa.co/v1/transaction/verify/*' => Http::sequence()
                ->push([
                    'status' => 'failed',
                    'data' => ['status' => 'pending'],
                ], 200)
                ->push([
                    'status' => 'success',
                    'data' => [
                        'amount' => 10250,
                        'currency' => 'ETB',
                        'status' => 'SUCCESS',
                        'reference' => 'CHAPA_GLOBAL_RCPT_100',
                    ],
                ], 200),
        ]);

        // 1. Advertiser creates 10,000 ETB campaign (Chapa checkout initialized, not paid yet)
        Sanctum::actingAs($this->advertiser);
        $createRes = $this->postJson('/api/campaigns', [
            'title' => 'Paid Gate Verification Ad',
            'video_url' => 'https://example.com/ad-gate.mp4',
            'budget' => 10000.00,
            'reward_per_view' => 5.00,
            'duration_seconds' => 15,
            'quiz_question' => 'What color was featured?',
            'quiz_options' => ['Emerald', 'Gold', 'Silver'],
            'quiz_correct_option' => 'Emerald',
        ])->assertCreated();

        $campaignId = (int) $createRes->json('data.id');
        $depositId = (int) $createRes->json('deposit_id');
        $depositRef = (string) $createRes->json('deposit_reference');

        // 2. While unpaid/draft: viewer feed hides it, video token forbids it, playback start rejects it, and manual status toggle rejects it
        Sanctum::actingAs($this->viewer);
        $feedIds = collect($this->getJson('/api/campaigns/feed')->assertOk()->json('data'))->pluck('id')->all();
        $this->assertNotContains($campaignId, $feedIds);
        $this->postJson("/api/campaigns/{$campaignId}/token")->assertStatus(403);
        $this->withHeaders(['X-Device-Fingerprint' => 'fp_viewer_gate_01'])
            ->postJson('/api/sessions/start', ['campaign_id' => $campaignId])
            ->assertStatus(404);

        Sanctum::actingAs($this->advertiser);
        $this->patchJson("/api/campaigns/{$campaignId}/status", ['status' => 'active'])->assertStatus(422);

        // 3. Admin CANNOT blindly approve an unpaid Chapa deposit without Chapa confirmation
        Sanctum::actingAs($admin);
        $this->postJson("/api/campaigns/admin/deposits/{$depositId}/approve")->assertStatus(422);
        $this->assertEquals(CampaignStatus::DRAFT, Campaign::findOrFail($campaignId)->status);

        // 4. Once Chapa returns SUCCESS, advertiser verify funds exact 10,000 ETB escrow (not doubled!) and queues new campaign for admin review
        Sanctum::actingAs($this->advertiser);
        $this->postJson("/api/campaigns/deposits/{$depositRef}/verify")
            ->assertOk()
            ->assertJsonPath('queued_for_review', true)
            ->assertJsonPath('data.status', CampaignStatus::PENDING_REVIEW->value)
            ->assertJsonPath('data.budget', 10000)
            ->assertJsonPath('data.remaining_budget', 10000);

        // Still hidden from viewers until admin approves the ad creative
        Sanctum::actingAs($this->viewer);
        $feedIdsPending = collect($this->getJson('/api/campaigns/feed')->assertOk()->json('data'))->pluck('id')->all();
        $this->assertNotContains($campaignId, $feedIdsPending);
        $this->postJson("/api/campaigns/{$campaignId}/token")->assertStatus(403);

        // Admin approves the funded campaign -> goes ACTIVE
        Sanctum::actingAs($admin);
        $this->postJson("/api/campaigns/{$campaignId}/review", ['action' => 'approve'])
            ->assertOk()
            ->assertJsonPath('data.status', CampaignStatus::ACTIVE->value);

        // 5. Now viewer sees campaign in feed, starts playback, watches full ad, passes quiz, and gets 5.00 ETB credited to wallet
        Sanctum::actingAs($this->viewer);
        $feedIdsAfter = collect($this->getJson('/api/campaigns/feed')->assertOk()->json('data'))->pluck('id')->all();
        $this->assertContains($campaignId, $feedIdsAfter);

        $sessionRes = $this->withHeaders(['X-Device-Fingerprint' => 'fp_viewer_gate_01'])
            ->postJson('/api/sessions/start', ['campaign_id' => $campaignId])
            ->assertCreated();

        $sessionId = (int) $sessionRes->json('data.id');
        $questionId = (int) $sessionRes->json('data.question.id');

        $this->travel(20)->seconds();

        $this->withHeaders(['X-Device-Fingerprint' => 'fp_viewer_gate_01'])
            ->postJson('/api/sessions/telemetry', [
                'session_id' => $sessionId,
                'duration' => 15.0,
                'watched_duration' => 15.0,
                'blur_count' => 0,
                'seek_count' => 0,
            ])->assertOk();

        $this->withHeaders(['X-Device-Fingerprint' => 'fp_viewer_gate_01'])
            ->postJson('/api/sessions/verify', [
                'session_id' => $sessionId,
                'question_id' => $questionId,
                'selected_option' => 'Emerald',
            ])->assertOk()
            ->assertJsonPath('rewarded', true);

        $this->getJson('/api/wallet')
            ->assertOk()
            ->assertJsonPath('balance.available_balance', 5);
    }
}
