<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\LedgerWallet\Actions\CalculateAvailableBalanceAction;
use App\Modules\LedgerWallet\Actions\CreditWalletRewardAction;
use App\Modules\LedgerWallet\Actions\DebitWalletForWithdrawalAction;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PayoutWebhookTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private User $advertiser;

    private string $chapaSecret = 'test_chapa_webhook_secret_key_123';

    private string $santimSecret = 'test_santim_webhook_token_xyz_456';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.chapa.webhook_secret' => $this->chapaSecret,
            'services.santimpay.token' => $this->santimSecret,
        ]);

        $this->user = User::create([
            'name' => 'Almaz Ayana',
            'phone' => '+251911445566',
            'password' => bcrypt('password123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $this->advertiser = User::create([
            'name' => 'Ethiopian Airlines',
            'phone' => '+251911999888',
            'password' => bcrypt('password123'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
            'kyb_status' => 'verified',
            'advertiser_verified_at' => now(),
        ]);
    }

    public function test_chapa_payout_webhook_rejects_missing_signature(): void
    {
        $payload = ['reference' => 'WITHDRAW-1234', 'status' => 'success'];

        $res = $this->postJson('/api/payouts/webhooks/chapa', $payload);

        $res->assertStatus(401)
            ->assertJson(['message' => 'Invalid webhook signature.']);
    }

    public function test_chapa_payout_webhook_rejects_invalid_signature(): void
    {
        $payload = ['reference' => 'WITHDRAW-1234', 'status' => 'success'];

        $res = $this->postJson('/api/payouts/webhooks/chapa', $payload, [
            'x-chapa-signature' => 'invalid_forged_hash',
        ]);

        $res->assertStatus(401)
            ->assertJson(['message' => 'Invalid webhook signature.']);
    }

    public function test_chapa_payout_webhook_accepts_valid_signature_and_completes_payout(): void
    {
        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'amount' => 150.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '+251911445566',
            'reference' => 'WITHDRAW-CHAPA-101',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        $payload = [
            'reference' => 'WITHDRAW-CHAPA-101',
            'status' => 'success',
            'transaction_id' => 'chapa_tx_998877',
        ];
        $payloadRaw = (string) json_encode($payload);
        $signature = hash_hmac('sha256', $payloadRaw, $this->chapaSecret);

        $res = $this->call(
            'POST',
            '/api/payouts/webhooks/chapa',
            [],
            [],
            [],
            [
                'HTTP_X_CHAPA_SIGNATURE' => $signature,
                'CONTENT_TYPE' => 'application/json',
            ],
            $payloadRaw
        );

        $res->assertOk()
            ->assertJson(['message' => 'Payout marked as COMPLETED.']);

        $withdrawal->refresh();
        $this->assertEquals(WithdrawalStatus::COMPLETED, $withdrawal->status);
        $this->assertEquals('chapa_tx_998877', $withdrawal->gateway_reference);
    }

    public function test_chapa_payout_webhook_is_idempotent(): void
    {
        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'amount' => 100.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '+251911445566',
            'reference' => 'WITHDRAW-IDEMPOTENT-1',
            'status' => WithdrawalStatus::COMPLETED,
        ]);

        $payload = [
            'reference' => 'WITHDRAW-IDEMPOTENT-1',
            'status' => 'success',
        ];
        $payloadRaw = (string) json_encode($payload);
        $signature = hash_hmac('sha256', $payloadRaw, $this->chapaSecret);

        $res = $this->call(
            'POST',
            '/api/payouts/webhooks/chapa',
            [],
            [],
            [],
            [
                'HTTP_X_CHAPA_SIGNATURE' => $signature,
                'CONTENT_TYPE' => 'application/json',
            ],
            $payloadRaw
        );

        $res->assertOk()
            ->assertJson(['message' => 'Webhook already processed.']);
    }

    public function test_santimpay_payout_webhook_failure_triggers_auto_refund(): void
    {
        // 1. User had 200 ETB, debited 150 ETB for withdrawal -> current balance 50 ETB
        app(CreditWalletRewardAction::class)->execute($this->user->id, Money::fromETB(200.00), 'INITIAL-REWARD');
        app(DebitWalletForWithdrawalAction::class)->execute($this->user->id, Money::fromETB(150.00), 'WITHDRAW-SANTIM-FAIL');

        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'amount' => 150.00,
            'method' => PayoutMethod::CBE_BIRR,
            'account_number' => '1000123456789',
            'reference' => 'WITHDRAW-SANTIM-FAIL',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        $payload = [
            'reference' => 'WITHDRAW-SANTIM-FAIL',
            'status' => 'failed',
            'failure_reason' => 'Beneficiary account invalid',
        ];
        $payloadRaw = (string) json_encode($payload);
        $signature = hash_hmac('sha256', $payloadRaw, $this->santimSecret);

        $res = $this->call(
            'POST',
            '/api/payouts/webhooks/santimpay',
            [],
            [],
            [],
            [
                'HTTP_SIGNED_TOKEN' => $signature,
                'CONTENT_TYPE' => 'application/json',
            ],
            $payloadRaw
        );

        $res->assertOk()
            ->assertJson(['message' => 'Payout marked as REJECTED and refunded.']);

        $withdrawal->refresh();
        $this->assertEquals(WithdrawalStatus::REJECTED, $withdrawal->status);

        // 2. Ledger must reflect refunded 150 ETB bringing available balance back to 200 ETB
        $balance = app(CalculateAvailableBalanceAction::class)->execute($this->user->id);
        $this->assertEquals(200.00, $balance->availableBalance->amount);

        $this->assertDatabaseHas('wallet_ledgers', [
            'user_id' => $this->user->id,
            'reference' => 'REF-WITHDRAW-SANTIM-FAIL',
            'amount' => 150.00,
            'balance_after' => 200.00,
        ]);
    }

    public function test_campaign_deposit_webhook_activates_campaign(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Deposit Activation Test',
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
            'reference' => 'DEP-CAMPAIGN-777',
            'amount' => 500.00,
            'currency' => 'ETB',
            'gateway' => 'chapa',
            'status' => 'pending',
        ]);

        $payload = [
            'tx_ref' => 'DEP-CAMPAIGN-777',
            'status' => 'success',
            'data' => [
                'id' => 'chapa_dep_tx_554433',
            ],
        ];
        $payloadRaw = (string) json_encode($payload);
        $signature = hash_hmac('sha256', $payloadRaw, $this->chapaSecret);

        $res = $this->call(
            'POST',
            '/api/campaigns/webhooks/deposit/chapa',
            [],
            [],
            [],
            [
                'HTTP_X_CHAPA_SIGNATURE' => $signature,
                'CONTENT_TYPE' => 'application/json',
            ],
            $payloadRaw
        );

        $res->assertOk()
            ->assertJson(['message' => 'Deposit processed and campaign activated.']);

        $deposit->refresh();
        $this->assertEquals('completed', $deposit->status);
        $this->assertEquals('chapa_dep_tx_554433', $deposit->gateway_reference);

        $campaign->refresh();
        $this->assertEquals(CampaignStatus::ACTIVE, $campaign->status);
        $this->assertEquals(500.00, $campaign->remaining_budget);
    }

    public function test_payout_webhook_rejects_unknown_gateway_and_malformed_timestamp(): void
    {
        $this->postJson('/api/payouts/webhooks/unknown', [
            'reference' => 'WD-FAKE',
            'status' => 'success',
        ])->assertStatus(404);

        $payload = json_encode(['reference' => 'WD-FAKE', 'status' => 'success']);
        $signature = hash_hmac('sha256', (string) $payload, $this->chapaSecret);

        $this->call(
            'POST',
            '/api/payouts/webhooks/chapa',
            [],
            [],
            [],
            [
                'HTTP_X_CHAPA_SIGNATURE' => $signature,
                'HTTP_X_WEBHOOK_TIMESTAMP' => 'not-a-timestamp',
                'CONTENT_TYPE' => 'application/json',
            ],
            (string) $payload
        )->assertStatus(400);
    }

    public function test_payout_webhook_fails_closed_in_production_without_ip_allowlist_or_timestamp(): void
    {
        $payload = json_encode(['reference' => 'WD-PROD', 'status' => 'success']);
        $signature = hash_hmac('sha256', (string) $payload, $this->chapaSecret);

        app()->detectEnvironment(fn () => 'production');
        try {
            config(['services.webhooks.allowed_ips' => []]);

            $this->call(
                'POST',
                '/api/payouts/webhooks/chapa',
                [],
                [],
                [],
                [
                    'HTTP_X_CHAPA_SIGNATURE' => $signature,
                    'CONTENT_TYPE' => 'application/json',
                ],
                (string) $payload
            )->assertStatus(403);

            config(['services.webhooks.allowed_ips' => ['127.0.0.1']]);

            $this->call(
                'POST',
                '/api/payouts/webhooks/chapa',
                [],
                [],
                [],
                [
                    'HTTP_X_CHAPA_SIGNATURE' => $signature,
                    'CONTENT_TYPE' => 'application/json',
                ],
                (string) $payload
            )->assertStatus(400);
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }

    public function test_reconcile_command_resolves_telebirr_payout_via_chapa_fallback(): void
    {
        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'reference' => 'WD-RECON-TELEBIRR',
            'amount' => 150.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '+251911445566',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        DB::table('withdrawal_requests')
            ->where('id', $withdrawal->id)
            ->update(['updated_at' => now()->subMinutes(20)]);

        Http::fake([
            'https://api.chapa.co/v1/transfers/verify/WD-RECON-TELEBIRR' => Http::response([
                'status' => 'success',
                'data' => ['status' => 'success'],
            ], 200),
        ]);

        app()->detectEnvironment(fn () => 'production');
        try {
            config([
                'services.santimpay.token' => '',
                'services.chapa.secret_key' => 'CHASECK_TEST-reconcile',
                'services.chapa.base_url' => 'https://api.chapa.co/v1',
            ]);

            $this->artisan('payouts:reconcile', ['--minutes' => 15])
                ->assertSuccessful();
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }

        $withdrawal->refresh();
        $this->assertEquals(WithdrawalStatus::COMPLETED, $withdrawal->status);
        $this->assertNotNull($withdrawal->processed_at);
    }
}
