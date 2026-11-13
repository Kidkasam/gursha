<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class RequestWithdrawalAction
{
    public const MINIMUM_CASHOUT_ETB = 100.0;
    public const NBE_DAILY_CEILING_ETB = 5000.0;
    public const NBE_MONTHLY_CEILING_ETB = 30000.0;

    public function __construct(
        protected WalletBalanceInterface $walletBalance
    ) {}

    public function execute(int $userId, Money $amount, PayoutMethod $method, string $accountNumber): WithdrawalRequest
    {
        // 1. Minimum cashout threshold enforcement
        if ($amount->amount < self::MINIMUM_CASHOUT_ETB) {
            throw new InvalidArgumentException(
                sprintf('Minimum cashout amount is %.2f ETB.', self::MINIMUM_CASHOUT_ETB)
            );
        }

        return DB::transaction(function () use ($userId, $amount, $method, $accountNumber) {
            // 2. National Bank of Ethiopia (NBE) 24-hour daily limit enforcement
            $past24hTotal = (float) WithdrawalRequest::where('user_id', $userId)
                ->whereIn('status', [
                    WithdrawalStatus::COMPLETED,
                    WithdrawalStatus::PROCESSING,
                    WithdrawalStatus::PENDING,
                ])
                ->where('created_at', '>=', now()->subHours(24))
                ->sum('amount');

            if (($past24hTotal + $amount->amount) > self::NBE_DAILY_CEILING_ETB) {
                $remaining = max(0.0, self::NBE_DAILY_CEILING_ETB - $past24hTotal);
                throw new InvalidArgumentException(
                    sprintf(
                        'NBE Compliance: Daily cashout limit of %.2f ETB exceeded. You can withdraw at most %.2f ETB in the next 24 hours.',
                        self::NBE_DAILY_CEILING_ETB,
                        $remaining
                    )
                );
            }

            // 3. National Bank of Ethiopia (NBE) 30-day cumulative monthly limit enforcement
            $past30dTotal = (float) WithdrawalRequest::where('user_id', $userId)
                ->whereIn('status', [
                    WithdrawalStatus::COMPLETED,
                    WithdrawalStatus::PROCESSING,
                    WithdrawalStatus::PENDING,
                ])
                ->where('created_at', '>=', now()->subDays(30))
                ->sum('amount');

            if (($past30dTotal + $amount->amount) > self::NBE_MONTHLY_CEILING_ETB) {
                throw new InvalidArgumentException(
                    sprintf(
                        'NBE Compliance: Monthly cumulative cashout ceiling of %.2f ETB exceeded.',
                        self::NBE_MONTHLY_CEILING_ETB
                    )
                );
            }

            $reference = 'WD-' . date('Ymd') . '-' . Str::upper(Str::random(8));

            // 4. Debit available ledger balance using pessimistic row lock
            $debited = $this->walletBalance->debit($userId, $amount, $reference);

            if (!$debited) {
                throw new InvalidArgumentException('Insufficient funds in wallet for this withdrawal.');
            }

            // 5. Create pending withdrawal record
            return WithdrawalRequest::create([
                'user_id'        => $userId,
                'reference'      => $reference,
                'amount'         => $amount->amount,
                'method'         => $method,
                'account_number' => $accountNumber,
                'status'         => WithdrawalStatus::PENDING,
            ]);
        });
    }
}
