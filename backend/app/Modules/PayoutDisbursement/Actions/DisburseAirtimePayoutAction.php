<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Adapters\BulkAirtimeAdapter;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;

class DisburseAirtimePayoutAction
{
    public function __construct(
        protected BulkAirtimeAdapter $airtimeAdapter
    ) {}

    public function execute(WithdrawalRequest $request): bool
    {
        // TODO: Process Airtime disbursement
        return true;
    }
}
