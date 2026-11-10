<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\LedgerWallet\Actions\CalculateAvailableBalanceAction;
use App\Modules\LedgerWallet\Actions\CreditWalletRewardAction;
use App\Modules\LedgerWallet\Actions\DebitWalletForWithdrawalAction;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\LedgerWallet\Events\WalletBalanceUpdatedEvent;
use App\Shared\Enums\LedgerEntryType;
use App\Shared\Enums\UserRole;
use App\Shared\ValueObjects\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use InvalidArgumentException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LedgerWalletTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::create([
            'name' => 'Abebe Bikila',
            'phone' => '+251911223344',
            'password' => bcrypt('password123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
    }

    public function test_it_credits_wallet_reward_and_increments_balance(): void
    {
        Event::fake([WalletBalanceUpdatedEvent::class]);

        $creditAction = app(CreditWalletRewardAction::class);

        // First credit of 2.50 ETB
        $ledger1 = $creditAction->execute($this->user->id, Money::fromETB(2.50), 'SESSION-001');

        $this->assertEquals(2.50, $ledger1->amount);
        $this->assertEquals(2.50, $ledger1->balance_after);
        $this->assertEquals(LedgerEntryType::CREDIT_REWARD, $ledger1->type);
        $this->assertDatabaseHas('wallet_ledgers', [
            'user_id' => $this->user->id,
            'reference' => 'SESSION-001',
            'amount' => 2.50,
            'balance_after' => 2.50,
        ]);

        // Second credit of 5.00 ETB
        $ledger2 = $creditAction->execute($this->user->id, Money::fromETB(5.00), 'SESSION-002');

        $this->assertEquals(5.00, $ledger2->amount);
        $this->assertEquals(7.50, $ledger2->balance_after);

        $balanceAction = app(CalculateAvailableBalanceAction::class);
        $balanceDto = $balanceAction->execute($this->user->id);

        $this->assertEquals(7.50, $balanceDto->availableBalance->amount);
        $this->assertEquals(0.00, $balanceDto->lockedBalance->amount);

        Event::assertDispatched(WalletBalanceUpdatedEvent::class, 2);
    }

    public function test_it_rejects_overdraft_withdrawal_when_balance_is_insufficient(): void
    {
        $creditAction = app(CreditWalletRewardAction::class);
        $debitAction = app(DebitWalletForWithdrawalAction::class);

        // Credit 15.00 ETB
        $creditAction->execute($this->user->id, Money::fromETB(15.00), 'SESSION-INITIAL');

        // Attempt to withdraw 50.00 ETB (more than available)
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('Insufficient funds in wallet for this withdrawal.');

        try {
            $debitAction->execute($this->user->id, Money::fromETB(50.00), 'WITHDRAWAL-OVERDRAFT');
        } finally {
            // Confirm ledger state remains clean and un-debited
            $balanceAction = app(CalculateAvailableBalanceAction::class);
            $balanceDto = $balanceAction->execute($this->user->id);

            $this->assertEquals(15.00, $balanceDto->availableBalance->amount);
            $this->assertDatabaseMissing('wallet_ledgers', [
                'reference' => 'WITHDRAWAL-OVERDRAFT',
            ]);
        }
    }

    public function test_it_debits_wallet_when_balance_is_sufficient(): void
    {
        Event::fake([WalletBalanceUpdatedEvent::class]);

        $creditAction = app(CreditWalletRewardAction::class);
        $debitAction = app(DebitWalletForWithdrawalAction::class);

        // Credit 100.00 ETB
        $creditAction->execute($this->user->id, Money::fromETB(100.00), 'DEPOSIT-100');

        // Debit 40.00 ETB
        $debit = $debitAction->execute($this->user->id, Money::fromETB(40.00), 'WITHDRAW-40');

        $this->assertEquals(40.00, $debit->amount);
        $this->assertEquals(60.00, $debit->balance_after);
        $this->assertEquals(LedgerEntryType::DEBIT_WITHDRAWAL, $debit->type);

        $balanceAction = app(CalculateAvailableBalanceAction::class);
        $balanceDto = $balanceAction->execute($this->user->id);

        $this->assertEquals(60.00, $balanceDto->availableBalance->amount);

        Event::assertDispatched(WalletBalanceUpdatedEvent::class, 2);
    }

    public function test_it_handles_refund_crediting_restoring_balance(): void
    {
        $creditAction = app(CreditWalletRewardAction::class);
        $debitAction = app(DebitWalletForWithdrawalAction::class);
        $walletService = app(WalletBalanceInterface::class);

        // Credit 150 ETB
        $creditAction->execute($this->user->id, Money::fromETB(150.00), 'REWARD-150');

        // Withdraw 100 ETB -> Remaining 50 ETB
        $debitAction->execute($this->user->id, Money::fromETB(100.00), 'WITHDRAW-100');

        // Payout failed at telecom gateway, issue automatic refund of 100 ETB
        $success = $walletService->credit($this->user->id, Money::fromETB(100.00), 'REF-WITHDRAW-100');
        $this->assertTrue($success);

        $balanceDto = app(CalculateAvailableBalanceAction::class)->execute($this->user->id);
        $this->assertEquals(150.00, $balanceDto->availableBalance->amount);

        $this->assertDatabaseHas('wallet_ledgers', [
            'user_id' => $this->user->id,
            'reference' => 'REF-WITHDRAW-100',
            'amount' => 100.00,
            'balance_after' => 150.00,
        ]);
    }

    public function test_it_returns_wallet_overview_via_api(): void
    {
        Sanctum::actingAs($this->user);

        $creditAction = app(CreditWalletRewardAction::class);
        $creditAction->execute($this->user->id, Money::fromETB(25.50), 'SESSION-API-TEST');

        $response = $this->getJson('/api/wallet');

        $response->assertOk()
            ->assertJsonStructure([
                'balance' => [
                    'available_balance',
                    'locked_balance',
                    'threshold_met',
                ],
                'transactions' => [
                    'data' => [
                        '*' => [
                            'id',
                            'amount',
                            'type',
                            'reference',
                            'balance_after',
                            'created_at',
                        ],
                    ],
                ],
            ]);

        $this->assertEquals(25.50, $response->json('balance.available_balance'));
        $this->assertFalse($response->json('balance.threshold_met')); // 25.50 < 100.00
    }
}
