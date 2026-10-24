<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;

class WithdrawalRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'amount',
        'method',
        'account_number',
        'status',
        'processed_at',
    ];

    protected function casts(): array
    {
        return [
            'method' => PayoutMethod::class,
            'status' => WithdrawalStatus::class,
            'amount' => 'float',
            'processed_at' => 'datetime',
        ];
    }
}
