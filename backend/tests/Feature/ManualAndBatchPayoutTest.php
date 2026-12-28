<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\LedgerWallet\Actions\CreditWalletRewardAction;
use App\Modules\PayoutDisbursement\Actions\RequestWithdrawalAction;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\ValueObjects\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ManualAndBatchPayoutTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $viewer1;

    private User $viewer2;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::forceCreate([
            'name' => 'Payout Admin',
            'phone' => '+251933445566',
            'password' => 'password123',
            'role' => UserRole::ADMIN,
            'phone_verified_at' => now(),
        ]);

        $this->viewer1 = User::forceCreate([
            'name' => 'Verified Viewer One',
            'phone' => '+251911223344',
            'email' => 'viewer1@gursha.et',
            'email_verified_at' => now(),
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $this->viewer2 = User::forceCreate([
            'name' => '=malicious_viewer',
            'phone' => '+251911223355',
            'email' => 'viewer2@gursha.et',
            'email_verified_at' => now(),
            'password' => 'password123',
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $credit = app(CreditWalletRewardAction::class);
        $credit->execute($this->viewer1->id, Money::fromETB(1000), 'SEED-1');
        $credit->execute($this->viewer2->id, Money::fromETB(1000), 'SEED-2');
    }

    public function test_admin_can_manually_complete_single_payout_with_receipt_and_notify_viewer(): void
    {
        Notification::fake();

        $withdrawal = app(RequestWithdrawalAction::class)->execute(
            $this->viewer1->id,
            Money::fromETB(200),
            PayoutMethod::TELEBIRR,
            '0911223344'
        );

        Sanctum::actingAs($this->admin);
        $this->postJson("/api/payouts/admin/{$withdrawal->id}/complete-manual", [
            'gateway_reference' => 'TB-TXN-20261215-01',
            'note' => 'Settled directly via Telebirr business phone',
        ])->assertOk()
            ->assertJsonPath('data.status', WithdrawalStatus::COMPLETED->value)
            ->assertJsonPath('data.gateway_reference', 'TB-TXN-20261215-01');

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'PAYOUT_COMPLETED_MANUAL',
            'target_id' => (string) $withdrawal->id,
        ]);

        Notification::assertSentTo($this->viewer1, PlatformEventNotification::class);
    }

    public function test_admin_can_export_locked_batch_csv_and_confirm_or_refund_batch_rows(): void
    {
        Notification::fake();

        $w1 = app(RequestWithdrawalAction::class)->execute(
            $this->viewer1->id,
            Money::fromETB(150),
            PayoutMethod::TELEBIRR,
            '0911223344'
        );
        $w2 = app(RequestWithdrawalAction::class)->execute(
            $this->viewer2->id,
            Money::fromETB(250),
            PayoutMethod::CBE_BIRR,
            '0911223355'
        );

        Sanctum::actingAs($this->admin);

        $exportRes = $this->postJson('/api/payouts/admin/batch/export', [
            'ids' => [$w1->id, $w2->id],
        ]);
        $exportRes->assertOk()
            ->assertJsonPath('data.count', 2)
            ->assertJsonPath('data.total_amount', 400);

        $batchRef = (string) $exportRes->json('data.batch_reference');
        $csv = (string) $exportRes->json('data.csv_content');
        $this->assertStringContainsString($batchRef, $csv);
        $this->assertStringContainsString($w1->reference, $csv);
        $this->assertStringContainsString($w2->reference, $csv);

        // Exporting again yields 422 because pending items are now atomically locked to processing
        $this->postJson('/api/payouts/admin/batch/export', [
            'ids' => [$w1->id, $w2->id],
        ])->assertStatus(422);

        // One row fails manual bank transfer and gets rejected/refunded; the other confirms with batch settlement
        $this->postJson("/api/payouts/admin/{$w2->id}/reject", [
            'reason' => 'CBE Birr wallet inactive',
        ])->assertOk()
            ->assertJsonPath('data.status', WithdrawalStatus::REJECTED->value);

        $this->postJson('/api/payouts/admin/batch/confirm', [
            'batch_reference' => $batchRef,
            'gateway_reference' => 'BATCH-SETTLE-1215',
            'note' => 'Afternoon bulk run',
        ])->assertOk()
            ->assertJsonPath('data.completed_count', 1)
            ->assertJsonPath('data.total_amount', 150);

        $w1->refresh();
        $w2->refresh();

        $this->assertEquals(WithdrawalStatus::COMPLETED, $w1->status);
        $this->assertSame("BATCH-SETTLE-1215#{$w1->id}", $w1->gateway_reference);
        $this->assertEquals(WithdrawalStatus::REJECTED, $w2->status);

        Notification::assertSentTo($this->viewer1, PlatformEventNotification::class);
        Notification::assertSentTo($this->viewer2, PlatformEventNotification::class);
    }
}
