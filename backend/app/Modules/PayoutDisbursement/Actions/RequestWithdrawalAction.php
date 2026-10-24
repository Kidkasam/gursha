<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\PayoutMethod;
use App\Shared\ValueObjects\Money;

class RequestWithdrawalAction
{
    public function __construct(
        protected WalletBalanceInterface $walletBalance
    ) {}

    public function execute(int $userId, Money $amount, PayoutMethod $method, string $accountNumber): WithdrawalRequest
    {
        // TODO: Enforce 100 ETB minimum gate, debit ledger, and create withdrawal record
        return new WithdrawalRequest();
    }
}
