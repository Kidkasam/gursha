<?php

declare(strict_types=1);

namespace App\Shared\Enums;

enum LedgerEntryType: string
{
    case CREDIT_REWARD = 'credit_reward';
    case DEBIT_WITHDRAWAL = 'debit_withdrawal';
    case REVERSAL = 'reversal';
}
