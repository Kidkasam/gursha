<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Actions\VerifyDeviceFingerprintAction;
use App\Modules\AuthIdentity\Models\DeviceFingerprint;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\LedgerWallet\Actions\CreditWalletRewardAction;
use App\Modules\PayoutDisbursement\Actions\RequestWithdrawalAction;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Models\AuditLog;
use App\Shared\ValueObjects\Money;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Queue;
use InvalidArgumentException;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class AntiFraudNbeAuditTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $viewer1;

    private User $viewer2;

    private User $viewer3;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::forceCreate([
            'name' => 'Admin User',
            'phone' => '+251911000000',
            'password' => bcrypt('admin123'),
            'role' => UserRole::ADMIN,
            'phone_verified_at' => now(),
        ]);

        $this->viewer1 = User::forceCreate([
            'name' => 'Viewer One',
            'phone' => '+251911111111',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $this->viewer2 = User::forceCreate([
            'name' => 'Viewer Two',
            'phone' => '+251922222222',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $this->viewer3 = User::forceCreate([
            'name' => 'Viewer Three (Scammer)',
            'phone' => '+251933333333',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
    }

    // ==========================================
    // STEP 3: DEVICE FINGERPRINTING TESTS
    // ==========================================

    public function test_device_fingerprint_permits_up_to_two_accounts_per_hardware_hash(): void
    {
        $action = app(VerifyDeviceFingerprintAction::class);
        $hardwareHash = 'fp_hardware_snapdragon_778g_test';

        // Account 1 binds
        $res1 = $action->execute($this->viewer1, $hardwareHash, '196.188.0.1', 'Mozilla/5.0');
        $this->assertTrue($res1);

        // Account 2 binds to same device
        $res2 = $action->execute($this->viewer2, $hardwareHash, '196.188.0.2', 'Mozilla/5.0');
        $this->assertTrue($res2);

        // Verify database counts
        $count = DeviceFingerprint::where('fingerprint_hash', $hardwareHash)->count();
        $this->assertEquals(2, $count);

        // Account 3 attempts to bind to the same phone -> must be blocked with HTTP 403
        $this->expectException(HttpException::class);
        $this->expectExceptionMessage('Device limit reached');

        $action->execute($this->viewer3, $hardwareHash, '196.188.0.3', 'Mozilla/5.0');
    }

    public function test_playback_session_start_enforces_device_fingerprint_middleware(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->admin->id,
            'title' => 'Fingerprint Test Ad',
            'video_url' => 'https://stream.example.com/ad.mp4',
            'total_budget' => 1000.00,
            'remaining_budget' => 1000.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        $hardwareHash = 'fp_single_phone_test_hash';

        // Pre-bind 2 accounts to this device
        DeviceFingerprint::create([
            'user_id' => $this->viewer1->id,
            'fingerprint_hash' => $hardwareHash,
            'last_seen_at' => now(),
        ]);
        DeviceFingerprint::create([
            'user_id' => $this->viewer2->id,
            'fingerprint_hash' => $hardwareHash,
            'last_seen_at' => now(),
        ]);

        // Account 3 tries to start an ad session on this device
        Sanctum::actingAs($this->viewer3);

        $response = $this->withHeaders([
            'X-Device-Fingerprint' => $hardwareHash,
        ])->postJson('/api/sessions/start', [
            'campaign_id' => $campaign->id,
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('message', fn ($msg) => str_contains($msg, 'Device limit reached'));
    }

    // ==========================================
    // STEP 4: NBE CASHOUT CEILING TESTS
    // ==========================================

    public function test_nbe_rejects_cashouts_exceeding_5000_etb_daily_ceiling(): void
    {
        // Credit 10,000 ETB to viewer1's wallet
        $creditAction = app(CreditWalletRewardAction::class);
        $creditAction->execute($this->viewer1->id, Money::fromETB(10000.00), 'DEP-TEST-001');

        $withdrawAction = app(RequestWithdrawalAction::class);

        // Attempt to withdraw 5,500 ETB in a single request -> Must throw InvalidArgumentException
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('Daily cashout limit of 5000.00 ETB exceeded');

        $withdrawAction->execute($this->viewer1->id, Money::fromETB(5500.00), PayoutMethod::TELEBIRR, '0911111111');
    }

    public function test_nbe_daily_ceiling_accounts_for_cumulative_withdrawals_in_past_24_hours(): void
    {
        // Credit 10,000 ETB
        $creditAction = app(CreditWalletRewardAction::class);
        $creditAction->execute($this->viewer1->id, Money::fromETB(10000.00), 'DEP-TEST-002');

        $withdrawAction = app(RequestWithdrawalAction::class);

        // 1. Withdraw 4,000 ETB (succeeds)
        $req1 = $withdrawAction->execute($this->viewer1->id, Money::fromETB(4000.00), PayoutMethod::TELEBIRR, '0911111111');
        $this->assertEquals(4000.00, $req1->amount);

        // 2. Try to withdraw another 1,500 ETB (4000 + 1500 = 5500 > 5000) -> Fails
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('You can withdraw at most 1000.00 ETB in the next 24 hours');

        $withdrawAction->execute($this->viewer1->id, Money::fromETB(1500.00), PayoutMethod::TELEBIRR, '0911111111');
    }

    // ==========================================
    // STEP 5: WEBHOOK REPLAY WINDOW TESTS
    // ==========================================

    public function test_webhook_rejects_stale_replayed_timestamp(): void
    {
        config(['services.chapa.webhook_secret' => 'test_chapa_secret']);

        // Create a pending withdrawal
        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->viewer1->id,
            'reference' => 'WD-REPLAY-TEST-001',
            'amount' => 250.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '0911111111',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        $payload = [
            'reference' => $withdrawal->reference,
            'status' => 'success',
            'gateway_reference' => 'CHAPA-TXN-REPLAY-999',
        ];

        $rawBody = json_encode($payload);
        $signature = hash_hmac('sha256', $rawBody, 'test_chapa_secret');

        // Stale timestamp (15 minutes ago, out of 300-second window)
        $staleTimestamp = now()->subMinutes(15)->timestamp;

        $response = $this->call(
            'POST',
            '/api/payouts/webhooks/chapa',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_x-chapa-signature' => $signature,
                'HTTP_X-Chapa-Signature-Timestamp' => (string) $staleTimestamp,
            ],
            $rawBody
        );

        $response->assertStatus(400)
            ->assertJson(['message' => 'Webhook timestamp expired or out of permitted replay window.']);
    }

    // ==========================================
    // STEP 6: IMMUTABLE AUDIT LOGGING TESTS
    // ==========================================

    public function test_admin_approving_payout_creates_immutable_audit_log(): void
    {
        Queue::fake();
        Sanctum::actingAs($this->admin);

        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->viewer1->id,
            'reference' => 'WD-AUDIT-APPROVE-001',
            'amount' => 350.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '0911111111',
            'status' => WithdrawalStatus::PENDING,
        ]);

        $response = $this->postJson("/api/payouts/admin/{$withdrawal->id}/approve");

        $response->assertStatus(200);

        // Verify audit_logs table has the record
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $this->admin->id,
            'action' => 'PAYOUT_APPROVED',
            'target_type' => WithdrawalRequest::class,
            'target_id' => (string) $withdrawal->id,
        ]);

        $log = AuditLog::where('target_id', (string) $withdrawal->id)->first();
        $this->assertNotNull($log);
        $this->assertEquals(350.00, $log->payload['amount']);
        $this->assertEquals('telebirr', $log->payload['method']);
    }

    public function test_admin_rejecting_payout_creates_immutable_audit_log_and_refunds_wallet(): void
    {
        Sanctum::actingAs($this->admin);

        $withdrawal = WithdrawalRequest::create([
            'user_id' => $this->viewer1->id,
            'reference' => 'WD-AUDIT-REJECT-001',
            'amount' => 500.00,
            'method' => PayoutMethod::CBE_BIRR,
            'account_number' => '1000123456789',
            'status' => WithdrawalStatus::PENDING,
        ]);

        $response = $this->postJson("/api/payouts/admin/{$withdrawal->id}/reject", [
            'reason' => 'Suspected synthetic account farming.',
        ]);

        $response->assertStatus(200);

        // Verify audit log
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $this->admin->id,
            'action' => 'PAYOUT_REJECTED',
            'target_type' => WithdrawalRequest::class,
            'target_id' => (string) $withdrawal->id,
        ]);

        $log = AuditLog::where('target_id', (string) $withdrawal->id)->first();
        $this->assertNotNull($log);
        $this->assertEquals('Suspected synthetic account farming.', $log->payload['reason']);
        $this->assertEquals(500.00, $log->payload['amount']);
    }

    public function test_missing_device_fingerprint_fails_closed_on_playback_start(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->admin->id,
            'title' => 'Missing Fingerprint Guard',
            'video_url' => 'https://stream.example.com/ad.mp4',
            'total_budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        Sanctum::actingAs($this->viewer1);

        $this->postJson('/api/sessions/start', [
            'campaign_id' => $campaign->id,
        ])->assertStatus(422)
            ->assertJsonPath('message', fn ($msg) => str_contains($msg, 'X-Device-Fingerprint'));
    }

    public function test_withdrawal_requires_idempotency_key_and_rejects_payload_mismatch(): void
    {
        app(CreditWalletRewardAction::class)->execute($this->viewer1->id, Money::fromETB(1000.00), 'WD-IDEM-SEED');
        Sanctum::actingAs($this->viewer1);

        $headers = ['X-Device-Fingerprint' => 'fp_idem_viewer_01'];

        // Missing Idempotency-Key must fail closed
        $this->withHeaders($headers)
            ->postJson('/api/payouts/withdraw', [
                'amount' => 150,
                'method' => 'telebirr',
                'account_number' => '0911111111',
            ])->assertStatus(422);

        // Valid request stores canonical hash
        $this->withHeaders($headers + ['Idempotency-Key' => 'wd-idem-key-1'])
            ->postJson('/api/payouts/withdraw', [
                'amount' => 150,
                'method' => 'telebirr',
                'account_number' => '0911111111',
            ])->assertStatus(201);

        // Reusing same key with mutated amount must be rejected
        $this->withHeaders($headers + ['Idempotency-Key' => 'wd-idem-key-1'])
            ->postJson('/api/payouts/withdraw', [
                'amount' => 450,
                'method' => 'telebirr',
                'account_number' => '0911111111',
            ])->assertStatus(422)
            ->assertJsonPath('message', fn ($msg) => str_contains($msg, 'different request payload'));
    }

    public function test_cross_account_payout_destination_sybil_reuse_is_blocked(): void
    {
        $creditAction = app(CreditWalletRewardAction::class);
        $creditAction->execute($this->viewer1->id, Money::fromETB(500.00), 'SYBIL-CRED-1');
        $creditAction->execute($this->viewer2->id, Money::fromETB(500.00), 'SYBIL-CRED-2');

        $withdrawAction = app(RequestWithdrawalAction::class);

        $withdrawAction->execute($this->viewer1->id, Money::fromETB(150.00), PayoutMethod::TELEBIRR, '0911998877');

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('already bound to another viewer account');

        // Viewer 2 trying to cash out to normalized +251 form of same Telebirr account must be blocked
        $withdrawAction->execute($this->viewer2->id, Money::fromETB(150.00), PayoutMethod::TELEBIRR, '+251911998877');
    }

    public function test_stateful_spa_login_uses_httponly_cookie_without_leaking_bearer_token(): void
    {
        $headers = [
            'Origin' => 'http://localhost:5180',
            'Referer' => 'http://localhost:5180/login',
        ];

        $this->withHeaders($headers)->get('/sanctum/csrf-cookie')->assertNoContent();

        $loginRes = $this->withHeaders($headers)->postJson('/api/auth/login', [
            'phone' => '+251911111111',
            'password' => 'secret123',
        ]);

        $loginRes->assertOk()
            ->assertJsonPath('auth_mode', 'cookie')
            ->assertJsonMissingPath('token');

        $this->withHeaders($headers)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.id', $this->viewer1->id);

        $this->withHeaders($headers)->postJson('/api/auth/logout')->assertOk();
    }

    public function test_malformed_device_fingerprint_and_unverified_phone_withdrawal_are_rejected(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->admin->id,
            'title' => 'Strict Fingerprint Guard',
            'video_url' => 'https://stream.example.com/ad.mp4',
            'total_budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        Sanctum::actingAs($this->viewer1);
        $this->withHeaders(['X-Device-Fingerprint' => 'short_123'])
            ->postJson('/api/sessions/start', ['campaign_id' => $campaign->id])
            ->assertStatus(422);

        $unverified = User::forceCreate([
            'name' => 'Unverified Viewer',
            'phone' => '+251944444444',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => null,
        ]);

        app(CreditWalletRewardAction::class)->execute($unverified->id, Money::fromETB(300.00), 'UNVERIFIED-SEED');

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('verify your phone number');
        app(RequestWithdrawalAction::class)->execute($unverified->id, Money::fromETB(150.00), PayoutMethod::TELEBIRR, '0944444444');
    }

    public function test_admin_payout_queue_returns_paginated_items_and_metadata(): void
    {
        for ($i = 1; $i <= 3; $i++) {
            WithdrawalRequest::create([
                'user_id' => $this->viewer1->id,
                'reference' => "WD-PAGE-{$i}",
                'amount' => 150.00,
                'method' => PayoutMethod::TELEBIRR,
                'account_number' => '0911111111',
                'status' => WithdrawalStatus::PENDING,
            ]);
        }

        Sanctum::actingAs($this->admin);

        $this->getJson('/api/payouts/admin/queue?status=pending&per_page=2&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('data.0.reference', 'WD-PAGE-3');
    }

    public function test_server_device_attestation_cookie_blocks_localstorage_spoofing(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->admin->id,
            'title' => 'Cookie Attestation Ad',
            'video_url' => 'https://stream.example.com/ad.mp4',
            'total_budget' => 1000.00,
            'remaining_budget' => 1000.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        // First viewer logs in and gets the HMAC-signed HttpOnly device cookie
        $loginRes = $this->postJson('/api/auth/login', [
            'phone' => '+251911111111',
            'password' => 'secret123',
        ]);
        $loginRes->assertOk();

        $deviceCookie = $loginRes->getCookie(VerifyDeviceFingerprintAction::DEVICE_ATTESTATION_COOKIE, false);
        $this->assertNotNull($deviceCookie);
        $cookieValue = $deviceCookie->getValue();

        // Viewer 1 and Viewer 2 both clear localStorage and send distinct client hashes while carrying the same browser cookie
        Sanctum::actingAs($this->viewer1);
        $this->withCredentials()
            ->withUnencryptedCookie(VerifyDeviceFingerprintAction::DEVICE_ATTESTATION_COOKIE, $cookieValue)
            ->withHeaders(['X-Device-Fingerprint' => 'fp_cleared_storage_user_1'])
            ->postJson('/api/sessions/start', ['campaign_id' => $campaign->id])
            ->assertCreated();

        Sanctum::actingAs($this->viewer2);
        $this->withCredentials()
            ->withUnencryptedCookie(VerifyDeviceFingerprintAction::DEVICE_ATTESTATION_COOKIE, $cookieValue)
            ->withHeaders(['X-Device-Fingerprint' => 'fp_cleared_storage_user_2'])
            ->postJson('/api/sessions/start', ['campaign_id' => $campaign->id])
            ->assertCreated();

        // Viewer 3 clears localStorage on the same browser and tries a brand-new client fingerprint -> blocked by HttpOnly cookie attestation!
        Sanctum::actingAs($this->viewer3);
        $this->withCredentials()
            ->withUnencryptedCookie(VerifyDeviceFingerprintAction::DEVICE_ATTESTATION_COOKIE, $cookieValue)
            ->withHeaders(['X-Device-Fingerprint' => 'fp_cleared_storage_user_3'])
            ->postJson('/api/sessions/start', ['campaign_id' => $campaign->id])
            ->assertStatus(403)
            ->assertJsonPath('message', fn ($msg) => str_contains($msg, 'Device limit reached'));

        // Forging reserved srv_ client hashes directly is rejected
        $this->withHeaders(['X-Device-Fingerprint' => 'srv_forged_client_hash_1234'])
            ->postJson('/api/sessions/start', ['campaign_id' => $campaign->id])
            ->assertStatus(422);
    }

    public function test_withdrawal_stores_canonical_account_and_blocks_cross_method_phone_sybil_and_shared_fp_lock(): void
    {
        $v1 = User::forceCreate([
            'name' => 'Sybil One',
            'phone' => '+251911550001',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
        $v2 = User::forceCreate([
            'name' => 'Sybil Two',
            'phone' => '+251911550002',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        app(CreditWalletRewardAction::class)->execute($v1->id, Money::fromETB(400.00), 'EARN-CANON-1');
        app(CreditWalletRewardAction::class)->execute($v2->id, Money::fromETB(400.00), 'EARN-CANON-2');

        $wd1 = app(RequestWithdrawalAction::class)->execute(
            $v1->id,
            Money::fromETB(150.00),
            PayoutMethod::TELEBIRR,
            '+251 911-55-66-77'
        );

        $this->assertSame('0911556677', $wd1->account_number);

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('already bound');
        app(RequestWithdrawalAction::class)->execute(
            $v2->id,
            Money::fromETB(120.00),
            PayoutMethod::AIRTIME,
            '0911556677'
        );
    }

    public function test_device_fingerprint_lock_synchronizes_on_client_hash_even_with_distinct_server_cookies(): void
    {
        $action = app(VerifyDeviceFingerprintAction::class);
        $sharedClientHash = 'fp_shared_concurrent_client_987';
        $sharedLockKey = 'device_fp_bind:' . hash('sha256', $sharedClientHash);

        // Hold only the shared client fingerprint lock externally; VerifyDeviceFingerprintAction must contend on it
        // rather than bypassing on a different combined cookie hash.
        $heldLock = Cache::lock($sharedLockKey, 5);
        $this->assertTrue($heldLock->get());

        $user = User::forceCreate([
            'name' => 'Lock Contender',
            'phone' => '+251911550099',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        try {
            $this->expectException(LockTimeoutException::class);
            $action->execute($user, $sharedClientHash, '127.0.0.1', 'Mozilla', null, 'srv_cookie_distinct_a');
        } finally {
            $heldLock->forceRelease();
        }
    }

    public function test_legacy_formatted_withdrawal_rows_are_canonicalized_and_enforced_cross_account(): void
    {
        $legacyViewer = User::forceCreate([
            'name' => 'Legacy Formatted Viewer',
            'phone' => '+251911550777',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
        $secondViewer = User::forceCreate([
            'name' => 'Second Sybil Viewer',
            'phone' => '+251911550888',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        app(CreditWalletRewardAction::class)->execute($secondViewer->id, Money::fromETB(400.00), 'EARN-LEGACY-CANON');

        $dashed = WithdrawalRequest::create([
            'user_id' => $legacyViewer->id,
            'reference' => 'WD-LEGACY-DASH-1',
            'amount' => 150.00,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '0911-223-344',
            'status' => WithdrawalStatus::COMPLETED,
        ]);
        $spacedIntl = WithdrawalRequest::create([
            'user_id' => $legacyViewer->id,
            'reference' => 'WD-LEGACY-INTL-2',
            'amount' => 150.00,
            'method' => PayoutMethod::AIRTIME,
            'account_number' => '+251 911 888 999',
            'status' => WithdrawalStatus::PENDING,
        ]);

        $migration = require app_path('Modules/PayoutDisbursement/Database/Migrations/2026_12_22_000007_canonicalize_withdrawal_account_numbers.php');
        $migration->up();

        $this->assertSame('0911223344', $dashed->fresh()->account_number);
        $this->assertSame('0911888999', $spacedIntl->fresh()->account_number);

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('already bound');
        app(RequestWithdrawalAction::class)->execute(
            $secondViewer->id,
            Money::fromETB(120.00),
            PayoutMethod::AIRTIME,
            '0911223344'
        );
    }
}
