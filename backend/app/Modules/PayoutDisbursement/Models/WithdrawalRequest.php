<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Models;

use App\Modules\AuthIdentity\Models\User;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property PayoutMethod $method
 * @property WithdrawalStatus $status
 * @property float $amount
 * @property Carbon|null $processed_at
 */
class WithdrawalRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'reference',
        'amount',
        'method',
        'account_number',
        'status',
        'gateway_reference',
        'batch_reference',
        'failure_reason',
        'settlement_note',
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

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
