<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\PayoutDisbursement\Actions\DisburseTelebirrPayoutAction;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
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

        $this->advertiser = User::create([
            'name' => 'Tomoca Coffee',
            'phone' => '0922334455',
            'password' => 'password123',
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $this->otherAdvertiser = User::create([
            'name' => 'Other Brand',
            'phone' => '0922334466',
            'password' => 'password123',
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $this->viewer = User::create([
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

        // Owner verifies after checkout -> activates campaign atomically
        $verifyRes = $this->actingAs($this->advertiser)
            ->postJson("/api/campaigns/deposits/{$depositRef}/verify");

        $verifyRes->assertOk()
            ->assertJson([
                'already_completed' => false,
                'data' => [
                    'id' => $campaignId,
                    'status' => CampaignStatus::ACTIVE->value,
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
}
