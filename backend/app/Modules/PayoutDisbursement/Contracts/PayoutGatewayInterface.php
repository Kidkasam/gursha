<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Contracts;

use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Shared\ValueObjects\Money;

interface PayoutGatewayInterface
{
    /**
     * Disburse funds through the external payment provider.
     *
     * @param  string  $account  Target phone number or bank account number
     * @param  Money  $amount  Amount to disburse in ETB
     * @param  string  $reference  Unique internal idempotency reference (e.g. WD-xxxxx)
     */
    public function disburse(string $account, Money $amount, string $reference): GatewayPayoutResponseDTO;
}
