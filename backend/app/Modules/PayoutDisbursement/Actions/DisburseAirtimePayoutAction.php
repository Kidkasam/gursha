<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Adapters\BulkAirtimeAdapter;
use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Modules\PayoutDisbursement\Support\PayoutOutcomeRecorder;
use App\Shared\ValueObjects\Money;

class DisburseAirtimePayoutAction
{
    public function __construct(
        protected BulkAirtimeAdapter $airtimeAdapter
    ) {}

    public function executeOutcome(WithdrawalRequest $request): GatewayPayoutResponseDTO
    {
        $amount = Money::fromETB((float) $request->amount);
        $response = $this->airtimeAdapter->disburse($request->account_number, $amount, $request->reference);

        return PayoutOutcomeRecorder::recordOutcome($request, $response);
    }

    public function execute(WithdrawalRequest $request): bool
    {
        return $this->executeOutcome($request)->isSuccessful;
    }
}
