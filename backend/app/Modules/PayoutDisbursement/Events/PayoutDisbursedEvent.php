<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Events;

use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PayoutDisbursedEvent
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public WithdrawalRequest $withdrawal
    ) {}
}
