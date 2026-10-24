<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Adapters\ChapaPayoutAdapter;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;

class DisburseCbeBirrPayoutAction
{
    public function __construct(
        protected ChapaPayoutAdapter $chapa
    ) {}

    public function execute(WithdrawalRequest $request): bool
    {
        // TODO: Process CBE Birr payout via gateway
        return true;
    }
}
