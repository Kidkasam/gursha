<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\LedgerWallet\Actions\CalculateAvailableBalanceAction;
use App\Modules\LedgerWallet\Actions\CreditWalletRewardAction;
use App\Modules\LedgerWallet\Actions\DebitWalletForWithdrawalAction;
use App\Modules\PayoutDisbursement\Actions\ProcessDailyPayoutBatchAction;
use App\Modules\PayoutDisbursement\Actions\ReconcilePendingPayoutsAction;
use App\Modules\PayoutDisbursement\Jobs\ProcessPayoutDisbursementJob;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\PaymentWebhookVerifier;
use App\Shared\ValueObjects\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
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

        $this->user = User::forceCreate([
            'name' => 'Almaz Ayana',
            'phone' => '+251911445566',
            'password' => bcrypt('password123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $this->advertiser = User::forceCreate([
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
            'amount' => 500.00,
            'currency' => 'ETB',
            'data' => [
                'id' => 'chapa_dep_tx_554433',
                'amount' => 500.00,
                'currency' => 'ETB',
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
            ->assertJson(['message' => 'Deposit processed. Campaign escrow funded and queued for admin review.']);

        $deposit->refresh();
        $this->assertEquals('completed', $deposit->status);
        $this->assertEquals('chapa_dep_tx_554433', $deposit->gateway_reference);

        $campaign->refresh();
        $this->assertEquals(CampaignStatus::PENDING_REVIEW, $campaign->status);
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

    public function test_failed_async_payout_job_marks_rejected_and_refunds_viewer_wallet(): void
    {
        Notification::fake();

        $this->user->forceFill([
            'email' => 'viewer-refund@example.com',
            'email_verified_at' => now(),
        ])->save();

        // Seed 300 ETB then debit two separate 120 ETB withdrawals (leaving 60 ETB available)
        app(CreditWalletRewardAction::class)->execute($this->user->id, Money::fromETB(300.00), 'EARN-ASYNC-REFUND-BASE');
        app(DebitWalletForWithdrawalAction::class)->execute($this->user->id, Money::fromETB(120.00), 'WD-ASYNC-FAIL-CHAPA');
        app(DebitWalletForWithdrawalAction::class)->execute($this->user->id, Money::fromETB(120.00), 'WD-ASYNC-FAIL-AIRTIME');

        $cbeWithdrawal = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'reference' => 'WD-ASYNC-FAIL-CHAPA',
            'amount' => 120.00,
            'method' => PayoutMethod::CBE_BIRR,
            'account_number' => '100022334455',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        $airtimeWithdrawal = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'reference' => 'WD-ASYNC-FAIL-AIRTIME',
            'amount' => 120.00,
            'method' => PayoutMethod::AIRTIME,
            'account_number' => '+251911445566',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        Http::fake([
            'https://api.chapa.co/v1/transfers' => Http::response([
                'status' => 'failed',
                'message' => 'Beneficiary account validation failed',
            ], 422),
            'https://api.afromessage.com/api/airtime' => Http::response([
                'acknowledge' => 'error',
                'response' => ['message' => 'Carrier VAS service down'],
            ], 502),
        ]);

        app()->detectEnvironment(fn () => 'production');
        try {
            config([
                'services.chapa.secret_key' => 'CHASECK_TEST-async-fail',
                'services.chapa.base_url' => 'https://api.chapa.co/v1',
                'services.chapa.cbe_bank_code' => '128',
                'services.chapa.force_http_in_tests' => true,
                'services.airtime.driver' => 'afromessage',
                'services.airtime.afromessage_token' => 'test_afromessage_vas_token',
                'services.airtime.afromessage_url' => 'https://api.afromessage.com/api/airtime',
            ]);

            ProcessPayoutDisbursementJob::dispatchSync($cbeWithdrawal->id);
            ProcessPayoutDisbursementJob::dispatchSync($airtimeWithdrawal->id);
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }

        $cbeWithdrawal->refresh();
        $airtimeWithdrawal->refresh();

        $this->assertEquals(WithdrawalStatus::REJECTED, $cbeWithdrawal->status);
        $this->assertStringContainsString('Beneficiary account validation failed', (string) $cbeWithdrawal->failure_reason);

        // HTTP 502 is indeterminate after HTTP send: hold in PROCESSING for reconciliation without auto-refund
        $this->assertEquals(WithdrawalStatus::PROCESSING, $airtimeWithdrawal->status);
        $this->assertStringContainsString('502', (string) $airtimeWithdrawal->failure_reason);

        // Only the definitive 422 rejection (120 ETB) is refunded; Airtime 120 ETB stays held -> 180.00 ETB available
        $balance = app(CalculateAvailableBalanceAction::class)->execute($this->user->id);
        $this->assertEquals(180.00, $balance->availableBalance->amount);

        $this->assertDatabaseHas('wallet_ledgers', [
            'user_id' => $this->user->id,
            'reference' => 'REF-WD-ASYNC-FAIL-CHAPA',
            'amount' => 120.00,
        ]);
        $this->assertDatabaseMissing('wallet_ledgers', [
            'user_id' => $this->user->id,
            'reference' => 'REF-WD-ASYNC-FAIL-AIRTIME',
        ]);

        Notification::assertSentTo($this->user, PlatformEventNotification::class, function ($notification) {
            return str_contains($notification->subjectLine, 'WD-ASYNC-FAIL-CHAPA')
                && str_contains($notification->badge, 'Reversed');
        });
        Notification::assertNotSentTo($this->user, PlatformEventNotification::class, function ($notification) {
            return str_contains($notification->subjectLine, 'WD-ASYNC-FAIL-AIRTIME')
                && str_contains($notification->badge, 'Reversed');
        });
    }

    public function test_async_disbursement_and_reconcile_notify_verified_viewer_on_completion(): void
    {
        Notification::fake();

        $this->user->forceFill([
            'email' => 'viewer-paid@example.com',
            'email_verified_at' => now(),
        ])->save();

        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'reference' => 'WD-ASYNC-OK-01',
            'amount' => 175.00,
            'method' => PayoutMethod::CBE_BIRR,
            'account_number' => '100022334455',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        Http::fake([
            'https://api.chapa.co/v1/transfers' => Http::response([
                'status' => 'success',
                'data' => ['reference' => 'CHAPA_TRANSFER_OK_01'],
            ], 200),
        ]);

        config([
            'services.chapa.secret_key' => 'CHASECK_TEST-async-ok',
            'services.chapa.base_url' => 'https://api.chapa.co/v1',
            'services.chapa.cbe_bank_code' => '128',
            'services.chapa.force_http_in_tests' => true,
        ]);

        ProcessPayoutDisbursementJob::dispatchSync($withdrawal->id);

        $withdrawal->refresh();
        $this->assertEquals(WithdrawalStatus::COMPLETED, $withdrawal->status);
        $this->assertSame('CHAPA_TRANSFER_OK_01', $withdrawal->gateway_reference);

        Notification::assertSentTo($this->user, PlatformEventNotification::class, function ($notification) {
            return str_contains($notification->subjectLine, 'WD-ASYNC-OK-01')
                && str_contains($notification->badge, 'Disbursed');
        });
    }

    public function test_webhook_fails_closed_on_empty_secret_even_in_local_unless_explicitly_enabled(): void
    {
        $payload = json_encode(['tx_ref' => 'DEP-NO-SECRET', 'status' => 'success']);

        app()->detectEnvironment(fn () => 'local');
        try {
            config([
                'services.chapa.webhook_secret' => '',
                'services.webhooks.allow_unsigned_local' => false,
            ]);

            $this->call(
                'POST',
                '/api/campaigns/webhooks/deposit/chapa',
                [],
                [],
                [],
                ['CONTENT_TYPE' => 'application/json'],
                (string) $payload
            )->assertStatus(401);

            config(['services.webhooks.allow_unsigned_local' => true]);

            $this->call(
                'POST',
                '/api/campaigns/webhooks/deposit/chapa',
                [],
                [],
                [],
                ['CONTENT_TYPE' => 'application/json'],
                (string) $payload
            )->assertStatus(404); // Signature allowed only when explicitly opted in; proceeds to record lookup
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }

    public function test_deposit_webhook_rejects_underpaid_amount_and_non_etb_currency(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Mismatch Webhook Campaign',
            'video_url' => 'https://cdn.example.com/ad.mp4',
            'budget' => 500.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 2.50,
            'status' => CampaignStatus::DRAFT,
        ]);

        $deposit = CampaignDeposit::create([
            'campaign_id' => $campaign->id,
            'advertiser_id' => $this->advertiser->id,
            'reference' => 'DEP-MISMATCH-1',
            'amount' => 500.00,
            'currency' => 'ETB',
            'gateway' => 'chapa',
            'status' => 'pending',
        ]);

        foreach ([['amount' => 450.00, 'currency' => 'ETB'], ['amount' => 500.00, 'currency' => 'USD']] as $bad) {
            $raw = (string) json_encode([
                'tx_ref' => 'DEP-MISMATCH-1',
                'status' => 'success',
                'amount' => $bad['amount'],
                'currency' => $bad['currency'],
            ]);
            $sig = hash_hmac('sha256', $raw, $this->chapaSecret);

            $this->call(
                'POST',
                '/api/campaigns/webhooks/deposit/chapa',
                [],
                [],
                [],
                ['HTTP_X_CHAPA_SIGNATURE' => $sig, 'CONTENT_TYPE' => 'application/json'],
                $raw
            )->assertStatus(422);
        }

        $deposit->refresh();
        $campaign->refresh();
        $this->assertSame('pending', $deposit->status);
        $this->assertEquals(CampaignStatus::DRAFT, $campaign->status);
        $this->assertEquals(0.00, (float) $campaign->remaining_budget);
    }

    public function test_daily_payout_batch_holds_indeterminate_timeout_and_skips_batch_reconcile_while_saving_gateway_ref(): void
    {
        app(CreditWalletRewardAction::class)->execute($this->user->id, Money::fromETB(500.00), 'EARN-BATCH-01');
        app(DebitWalletForWithdrawalAction::class)->execute($this->user->id, Money::fromETB(150.00), 'WD-BATCH-TIMEOUT');

        $indeterminateWd = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'reference' => 'WD-BATCH-TIMEOUT',
            'amount' => 150.00,
            'method' => PayoutMethod::CBE_BIRR,
            'account_number' => '100022334455',
            'status' => WithdrawalStatus::PENDING,
        ]);

        $offlineBatchRow = WithdrawalRequest::create([
            'user_id' => $this->user->id,
            'reference' => 'WD-OFFLINE-CSV-1',
            'amount' => 100.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '0911223344',
            'status' => WithdrawalStatus::PROCESSING,
            'batch_reference' => 'BATCH-20261222-01',
        ]);
        WithdrawalRequest::where('id', $offlineBatchRow->id)->update(['updated_at' => now()->subHour()]);

        Http::fake([
            'https://api.chapa.co/v1/transfers' => Http::response(['message' => 'Upstream gateway timeout'], 504),
            'https://api.chapa.co/v1/transfers/verify/WD-BATCH-TIMEOUT' => Http::response([
                'status' => 'success',
                'data' => [
                    'status' => 'success',
                    'reference' => 'CHAPA_RECON_REF_99',
                ],
            ], 200),
        ]);

        app()->detectEnvironment(fn () => 'production');
        try {
            config([
                'services.chapa.secret_key' => 'CHASECK_TEST-batch-reconcile',
                'services.chapa.base_url' => 'https://api.chapa.co/v1',
                'services.chapa.cbe_bank_code' => '128',
                'services.chapa.force_http_in_tests' => true,
            ]);

            $batchStats = app(ProcessDailyPayoutBatchAction::class)->execute(10);
            $this->assertSame(1, $batchStats['held']);
            $this->assertSame(0, $batchStats['rejected']);

            $indeterminateWd->refresh();
            $this->assertEquals(WithdrawalStatus::PROCESSING, $indeterminateWd->status);
            $this->assertDatabaseMissing('wallet_ledgers', ['reference' => 'REF-WD-BATCH-TIMEOUT']);

            // Age the PROCESSING withdrawal so reconciliation evaluates it (while skipping offline batch row)
            WithdrawalRequest::where('id', $indeterminateWd->id)->update(['updated_at' => now()->subMinutes(30)]);

            $reconcileStats = app(ReconcilePendingPayoutsAction::class)->execute(15);
            $this->assertSame(1, $reconcileStats['evaluated']);
            $this->assertSame(1, $reconcileStats['completed']);

            $indeterminateWd->refresh();
            $this->assertEquals(WithdrawalStatus::COMPLETED, $indeterminateWd->status);
            $this->assertSame('CHAPA_RECON_REF_99', $indeterminateWd->gateway_reference);

            $offlineBatchRow->refresh();
            $this->assertEquals(WithdrawalStatus::PROCESSING, $offlineBatchRow->status);
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }

    public function test_santimpay_webhook_verifier_falls_back_on_empty_token_and_accepts_nested_created_at(): void
    {
        $privateKey = 'santim_private_fallback_key';
        $payload = (string) json_encode([
            'txnReference' => 'WD-SANTIM-NESTED',
            'status' => 'completed',
            'data' => [
                'created_at' => now()->toIso8601String(),
            ],
        ]);
        $signature = hash_hmac('sha256', $payload, $privateKey);

        app()->detectEnvironment(fn () => 'production');
        try {
            config([
                'services.santimpay.token' => '',
                'services.santimpay.private_key' => $privateKey,
            ]);

            $req = Request::create(
                '/api/payouts/webhooks/santimpay',
                'POST',
                [],
                [],
                [],
                [
                    'CONTENT_TYPE' => 'application/json',
                    'HTTP_SIGNED_TOKEN' => $signature,
                ],
                $payload
            );

            $verifier = app(PaymentWebhookVerifier::class);
            $this->assertTrue($verifier->validateSignature('santimpay', $req));
            $this->assertTrue($verifier->validateReplayWindow($req));
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }

    public function test_webhook_checks_signature_before_replay_and_header_cannot_override_stale_body_timestamp(): void
    {
        $staleBody = (string) json_encode([
            'reference' => 'WD-STALE-BODY',
            'status' => 'completed',
            'created_at' => now()->subHours(2)->toIso8601String(),
        ]);
        $validSig = hash_hmac('sha256', $staleBody, $this->chapaSecret);

        // Invalid signature returns 401 before replay-window check (even with stale body timestamp)
        $this->call(
            'POST',
            '/api/payouts/webhooks/chapa',
            [],
            [],
            [],
            [
                'HTTP_X_CHAPA_SIGNATURE' => 'invalid-signature',
                'HTTP_X_WEBHOOK_TIMESTAMP' => (string) now()->timestamp,
                'CONTENT_TYPE' => 'application/json',
            ],
            $staleBody
        )->assertStatus(401);

        // Fresh unsigned HTTP header must NOT override a stale signed body timestamp
        $this->call(
            'POST',
            '/api/payouts/webhooks/chapa',
            [],
            [],
            [],
            [
                'HTTP_X_CHAPA_SIGNATURE' => $validSig,
                'HTTP_X_WEBHOOK_TIMESTAMP' => (string) now()->timestamp,
                'CONTENT_TYPE' => 'application/json',
            ],
            $staleBody
        )->assertStatus(400);

        // Same invariant on deposit webhook endpoint
        $depositBody = (string) json_encode([
            'tx_ref' => 'DEP-STALE-BODY',
            'status' => 'success',
            'created_at' => now()->subHours(2)->toIso8601String(),
        ]);
        $depositSig = hash_hmac('sha256', $depositBody, $this->chapaSecret);

        $this->call(
            'POST',
            '/api/campaigns/webhooks/deposit/chapa',
            [],
            [],
            [],
            [
                'HTTP_X_CHAPA_SIGNATURE' => 'invalid-signature',
                'HTTP_X_WEBHOOK_TIMESTAMP' => (string) now()->timestamp,
                'CONTENT_TYPE' => 'application/json',
            ],
            $depositBody
        )->assertStatus(401);

        $this->call(
            'POST',
            '/api/campaigns/webhooks/deposit/chapa',
            [],
            [],
            [],
            [
                'HTTP_X_CHAPA_SIGNATURE' => $depositSig,
                'HTTP_X_WEBHOOK_TIMESTAMP' => (string) now()->timestamp,
                'CONTENT_TYPE' => 'application/json',
            ],
            $depositBody
        )->assertStatus(400);
    }
}
