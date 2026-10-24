<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Adapters\SantimPayAdapter;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;

class DisburseTelebirrPayoutAction
{
    public function __construct(
        protected SantimPayAdapter $santimPay
    ) {}

    public function execute(WithdrawalRequest $request): bool
    {
        // TODO: Process Telebirr payout via gateway
        return true;
    }
}
