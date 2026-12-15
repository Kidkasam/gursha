<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Adapters\BulkAirtimeAdapter;
use App\Modules\PayoutDisbursement\Events\PayoutDisbursedEvent;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\ValueObjects\Money;

class DisburseAirtimePayoutAction
{
    public function __construct(
        protected BulkAirtimeAdapter $airtimeAdapter
    ) {}

    public function execute(WithdrawalRequest $request): bool
    {
        $amount = Money::fromETB((float) $request->amount);
        $response = $this->airtimeAdapter->disburse($request->account_number, $amount, $request->reference);

        if ($response->isSuccessful) {
            $request->update([
                'status' => WithdrawalStatus::COMPLETED,
                'gateway_reference' => $response->gatewayReference,
                'processed_at' => now(),
            ]);

            PayoutDisbursedEvent::dispatch($request);

            return true;
        }

        $request->update([
            'status' => WithdrawalStatus::REJECTED,
            'failure_reason' => $response->errorMessage,
        ]);

        return false;
    }
}
