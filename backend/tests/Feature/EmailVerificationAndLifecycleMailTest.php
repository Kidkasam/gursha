<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Services\EmailVerificationService;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\LedgerWallet\Actions\CreditWalletRewardAction;
use App\Modules\PayoutDisbursement\Actions\RefundRejectedWithdrawalAction;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\ValueObjects\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\Mime\MessageConverter;
use Tests\TestCase;

class EmailVerificationAndLifecycleMailTest extends TestCase
{
    use RefreshDatabase;

    public function test_email_change_resets_verification_and_single_use_token_verifies_ownership(): void
    {
        Notification::fake();

        $user = User::forceCreate([
            'name' => 'Meron Tadesse',
            'phone' => '+251911220011',
            'email' => 'meron.old@gursha.et',
            'email_verified_at' => now(),
            'password' => bcrypt('secret1234'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        Sanctum::actingAs($user);

        // Changing email resets verification standing and queues a fresh verification email
        $this->putJson('/api/auth/demographics', [
            'email' => 'meron.new@gursha.et',
        ])->assertOk()
            ->assertJsonPath('data.email', 'meron.new@gursha.et')
            ->assertJsonPath('data.email_verified', false);

        $user->refresh();
        $this->assertNull($user->email_verified_at);

        $verifyUrl = '';
        Notification::assertSentTo($user, PlatformEventNotification::class, function (PlatformEventNotification $n) use (&$verifyUrl): bool {
            $verifyUrl = (string) $n->ctaPathOrUrl;

            return $n->badge === 'Email Verification';
        });

        parse_str((string) parse_url($verifyUrl, PHP_URL_QUERY), $query);
        $this->assertNotEmpty($query['token']);

        // Re-requesting within 60 seconds hits cooldown
        $this->postJson('/api/auth/email/verification-notification')
            ->assertStatus(429);

        // Consuming valid single-use verification token verifies ownership
        $this->postJson('/api/auth/email/verify', [
            'uid' => (int) $query['uid'],
            'email' => (string) $query['email'],
            'token' => (string) $query['token'],
        ])->assertOk()
            ->assertJsonPath('email_verified', true)
            ->assertJsonPath('data.email_verified', true);

        $this->assertNotNull($user->fresh()->email_verified_at);

        // Reusing already consumed token must fail
        $this->postJson('/api/auth/email/verify', [
            'uid' => (int) $query['uid'],
            'email' => (string) $query['email'],
            'token' => (string) $query['token'],
        ])->assertStatus(422);
    }

    public function test_lifecycle_emails_notify_only_verified_addresses_for_campaigns_and_payouts(): void
    {
        Notification::fake();

        $advertiserVerified = User::forceCreate([
            'name' => 'Brand Alpha',
            'phone' => '+251922330011',
            'email' => 'brand-alpha@gursha.et',
            'email_verified_at' => now(),
            'company_name' => 'Alpha PLC',
            'password' => bcrypt('secret1234'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
            'kyb_status' => 'verified',
            'advertiser_verified_at' => now(),
        ]);

        $advertiserUnverified = User::forceCreate([
            'name' => 'Brand Beta',
            'phone' => '+251922330012',
            'email' => 'unverified-beta@gursha.et',
            'email_verified_at' => null,
            'company_name' => 'Beta PLC',
            'password' => bcrypt('secret1234'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        // Unverified advertiser receives no lifecycle alerts on activation
        $draftUnverified = Campaign::create([
            'advertiser_id' => $advertiserUnverified->id,
            'title' => 'Silent Draft',
            'video_url' => 'https://example.com/silent.mp4',
            'budget' => 50,
            'remaining_budget' => 0,
            'reward_per_view' => 5,
            'status' => CampaignStatus::DRAFT,
        ]);
        $depositUnverified = CampaignDeposit::create([
            'campaign_id' => $draftUnverified->id,
            'advertiser_id' => $advertiserUnverified->id,
            'reference' => 'DEP-UNVERIFIED-1',
            'amount' => 50,
            'status' => 'pending',
        ]);
        app(FinalizeCampaignDepositAction::class)->execute($depositUnverified, 'CHAPA-1');
        Notification::assertNotSentTo($advertiserUnverified, PlatformEventNotification::class);

        // Verified advertiser receives Campaign Active + Campaign Depleted alerts
        $campaignVerified = Campaign::create([
            'advertiser_id' => $advertiserVerified->id,
            'title' => 'Telebirr Launch Spot',
            'video_url' => 'https://example.com/spot.mp4',
            'budget' => 5,
            'remaining_budget' => 0,
            'reward_per_view' => 5,
            'status' => CampaignStatus::DRAFT,
        ]);
        $depositVerified = CampaignDeposit::create([
            'campaign_id' => $campaignVerified->id,
            'advertiser_id' => $advertiserVerified->id,
            'reference' => 'DEP-VERIFIED-1',
            'amount' => 5,
            'status' => 'pending',
        ]);

        app(FinalizeCampaignDepositAction::class)->execute($depositVerified, 'CHAPA-2');
        $this->assertEquals(CampaignStatus::PENDING_REVIEW, $campaignVerified->fresh()->status);
        Notification::assertSentTo($advertiserVerified, PlatformEventNotification::class, fn ($n) => $n->badge === 'Pending Ad Review');

        // Topping up an already-approved DEPLETED campaign sends Campaign Active and reactivates immediately
        $depletedCampaign = Campaign::create([
            'advertiser_id' => $advertiserVerified->id,
            'title' => 'Approved Return Spot',
            'video_url' => 'https://example.com/spot-return.mp4',
            'budget' => 10,
            'remaining_budget' => 0,
            'reward_per_view' => 5,
            'status' => CampaignStatus::DEPLETED,
        ]);
        $topUpVerified = CampaignDeposit::create([
            'campaign_id' => $depletedCampaign->id,
            'advertiser_id' => $advertiserVerified->id,
            'reference' => 'DEP-VERIFIED-TOPUP-1',
            'amount' => 5,
            'status' => 'pending',
        ]);
        app(FinalizeCampaignDepositAction::class)->execute($topUpVerified, 'CHAPA-2-TOPUP');
        $this->assertEquals(CampaignStatus::ACTIVE, $depletedCampaign->fresh()->status);
        Notification::assertSentTo($advertiserVerified, PlatformEventNotification::class, fn ($n) => $n->badge === 'Campaign Active');

        // Activate campaign after admin approval to test depletion mail behavior
        $campaignVerified->update(['status' => CampaignStatus::ACTIVE]);

        // Reserving the last view must NOT prematurely trigger Escrow Depleted while viewer session is still active
        app(CampaignBudgetInterface::class)->reserveReward($campaignVerified->id);
        Notification::assertNotSentTo($advertiserVerified, PlatformEventNotification::class, fn ($n) => $n->badge === 'Escrow Depleted');

        // Releasing a reservation reopens campaign to ACTIVE cleanly without sending depleted email
        app(CampaignBudgetInterface::class)->releaseReservation($campaignVerified->id, Money::fromETB(5.00));
        $this->assertEquals(CampaignStatus::ACTIVE, $campaignVerified->fresh()->status);

        // Once the slot is finalized and zero open reservations remain, notifyIfExhausted sends Escrow Depleted
        app(CampaignBudgetInterface::class)->reserveReward($campaignVerified->id);
        app(CampaignBudgetInterface::class)->notifyIfExhausted($campaignVerified->id);
        Notification::assertSentTo($advertiserVerified, PlatformEventNotification::class, fn ($n) => $n->badge === 'Escrow Depleted');

        // Verified viewer receives Payout Completed and Payout Reversed alerts
        $viewerVerified = User::forceCreate([
            'name' => 'Verified Viewer',
            'phone' => '+251911330011',
            'email' => 'viewer-ok@gursha.et',
            'email_verified_at' => now(),
            'password' => bcrypt('secret1234'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        app(CreditWalletRewardAction::class)->execute($viewerVerified->id, Money::fromETB(500.00), 'SEED-ALERT-1');

        $wdComplete = WithdrawalRequest::create([
            'user_id' => $viewerVerified->id,
            'reference' => 'WD-MAIL-OK-1',
            'amount' => 150,
            'method' => PayoutMethod::TELEBIRR,
            'account_number' => '0911330011',
            'status' => WithdrawalStatus::PROCESSING,
        ]);

        config(['services.chapa.webhook_secret' => 'test-secret', 'services.chapa.ip_allowlist' => '']);
        $payload = json_encode(['reference' => 'WD-MAIL-OK-1', 'status' => 'completed', 'gateway_reference' => 'GW-1']);
        $sig = hash_hmac('sha256', (string) $payload, 'test-secret');

        $this->withHeaders([
            'Chapa-Signature' => $sig,
            'X-Webhook-Timestamp' => (string) now()->timestamp,
        ])->postJson('/api/payouts/webhooks/chapa', json_decode((string) $payload, true))->assertOk();

        Notification::assertSentTo($viewerVerified, PlatformEventNotification::class, fn ($n) => $n->badge === 'Payout Disbursed');

        $wdReject = WithdrawalRequest::create([
            'user_id' => $viewerVerified->id,
            'reference' => 'WD-MAIL-REJ-1',
            'amount' => 120,
            'method' => PayoutMethod::CBE_BIRR,
            'account_number' => '1000123456789',
            'status' => WithdrawalStatus::PENDING,
        ]);

        app(RefundRejectedWithdrawalAction::class)->execute($wdReject->id, 'Bank maintenance window');
        Notification::assertSentTo($viewerVerified, PlatformEventNotification::class, fn ($n) => $n->badge === 'Payout Reversed');
    }

    public function test_branded_lifecycle_and_verification_templates_render_html_and_plain_text(): void
    {
        $viewer = User::forceCreate([
            'name' => 'Liya Mekonnen',
            'phone' => '+251911440011',
            'email' => 'liya@gursha.et',
            'password' => bcrypt('secret1234'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        config(['mail.default' => 'array']);
        $url = app(EmailVerificationService::class)->buildVerificationUrl($viewer->id, 'liya@gursha.et', str_repeat('a', 64));
        $notification = PlatformEventNotification::verifyEmail($url, 60);

        Notification::sendNow($viewer, $notification);
        $messages = Mail::mailer('array')->getSymfonyTransport()->messages();
        $this->assertCount(1, $messages);

        $email = MessageConverter::toEmail($messages[0]->getOriginalMessage());
        $html = (string) $email->getHtmlBody();
        $text = (string) $email->getTextBody();

        $this->assertStringContainsString('cid:', $html);
        $this->assertStringContainsString('/verify-email?', $html);
        $this->assertStringContainsString('token=' . str_repeat('a', 64) . '&email=liya%40gursha.et', $text);
        $this->assertNotEmpty($email->getAttachments());
    }

    public function test_stale_hold_release_command_triggers_depleted_alert_when_remaining_budget_below_reward(): void
    {
        Notification::fake();

        $advertiser = User::forceCreate([
            'name' => 'Verified Stale Hold Brand',
            'phone' => '+251922556677',
            'email' => 'stale-brand@gursha.et',
            'email_verified_at' => now(),
            'password' => bcrypt('secret1234'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $viewer = User::forceCreate([
            'name' => 'Viewer Abandoner',
            'phone' => '+251911556677',
            'password' => bcrypt('secret1234'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        // Remaining budget (0.50 ETB) is already below reward_per_view (5.00 ETB),
        // while an abandoned interaction still holds `budget_reserved = true`.
        $campaign = Campaign::create([
            'advertiser_id' => $advertiser->id,
            'title' => 'Dust Remaining Spot',
            'video_url' => 'https://example.com/dust.mp4',
            'budget' => 50.00,
            'remaining_budget' => 0.50,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DEPLETED,
        ]);

        $staleInteraction = AdInteraction::create([
            'user_id' => $viewer->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 0,
            'completed' => false,
            'quiz_passed' => false,
            'telemetry_flags' => [
                'budget_reserved' => true,
                'reserved_reward_amount' => 0.00,
            ],
        ]);
        AdInteraction::where('id', $staleInteraction->id)->update(['created_at' => now()->subMinutes(20)]);

        // SQL JSON check blocks premature email while the open reservation exists
        app(CampaignBudgetInterface::class)->notifyIfExhausted($campaign->id);
        Notification::assertNothingSent();

        // Releasing stale holds closes the abandoned session and notifies exhaustion afterward
        $this->artisan('campaigns:release-stale-holds --minutes=10')->assertExitCode(0);

        Notification::assertSentTo(
            $advertiser,
            PlatformEventNotification::class,
            fn (PlatformEventNotification $n): bool => $n->badge === 'Escrow Depleted'
        );
    }
}
