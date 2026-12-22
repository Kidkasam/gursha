<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Adapters\ChapaPayoutAdapter;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Modules\PayoutDisbursement\Support\PayoutOutcomeRecorder;
use App\Shared\Enums\PayoutMethod;
use App\Shared\ValueObjects\Money;

class DisburseCbeBirrPayoutAction
{
    public function __construct(
        protected ChapaPayoutAdapter $chapa
    ) {}

    public function execute(WithdrawalRequest $request): bool
    {
        $amount = Money::fromETB((float) $request->amount);
        $accountName = $request->user?->name ?? 'Gursha Viewer';
        $response = $this->chapa->disburseWithContext(
            $request->account_number,
            $amount,
            $request->reference,
            PayoutMethod::CBE_BIRR,
            $accountName
        );

        return PayoutOutcomeRecorder::record($request, $response);
    }
}
