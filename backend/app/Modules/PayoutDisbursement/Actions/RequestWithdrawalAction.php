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
    private const MINIMUM_CASHOUT_ETB = 100.0;

    public function __construct(
        protected WalletBalanceInterface $walletBalance
    ) {}

    public function execute(int $userId, Money $amount, PayoutMethod $method, string $accountNumber): WithdrawalRequest
    {
        if ($amount->amount < self::MINIMUM_CASHOUT_ETB) {
            throw new InvalidArgumentException(
                sprintf('Minimum cashout amount is %.2f ETB.', self::MINIMUM_CASHOUT_ETB)
            );
        }

        return DB::transaction(function () use ($userId, $amount, $method, $accountNumber) {
           
            $reference = 'WD-' . date('Ymd') . '-' . Str::upper(Str::random(8));

            
            $debited = $this->walletBalance->debit($userId, $amount, $reference);

            if (!$debited) {
                throw new InvalidArgumentException('Insufficient funds in wallet for this withdrawal.');
            }

           
            return WithdrawalRequest::create([
                'user_id' => $userId,
                'reference' => $reference,
                'amount' => $amount->amount,
                'method' => $method,
                'account_number' => $accountNumber,
                'status' => WithdrawalStatus::PENDING,
            ]);
        });
    }
}