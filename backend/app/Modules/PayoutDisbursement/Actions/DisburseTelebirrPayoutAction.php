<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Adapters\ChapaPayoutAdapter;
use App\Modules\PayoutDisbursement\Adapters\SantimPayAdapter;
use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Modules\PayoutDisbursement\Support\PayoutOutcomeRecorder;
use App\Shared\Enums\PayoutMethod;
use App\Shared\ValueObjects\Money;

class DisburseTelebirrPayoutAction
{
    public function __construct(
        protected SantimPayAdapter $santimPay,
        protected ChapaPayoutAdapter $chapa
    ) {}

    public function executeOutcome(WithdrawalRequest $request): GatewayPayoutResponseDTO
    {
        $amount = Money::fromETB((float) $request->amount);
        $useChapaFallback = empty(config('services.santimpay.token')) && ! empty(config('services.chapa.secret_key'));

        $response = $useChapaFallback
            ? $this->chapa->disburseWithContext(
                $request->account_number,
                $amount,
                $request->reference,
                PayoutMethod::TELEBIRR,
                $request->user?->name ?? 'Gursha Viewer'
            )
            : $this->santimPay->disburse($request->account_number, $amount, $request->reference);

        return PayoutOutcomeRecorder::recordOutcome($request, $response);
    }

    public function execute(WithdrawalRequest $request): bool
    {
        return $this->executeOutcome($request)->isSuccessful;
    }
}
