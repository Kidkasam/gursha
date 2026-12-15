<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Models;

use App\Modules\AuthIdentity\Models\User;
use App\Shared\Enums\LedgerEntryType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property LedgerEntryType $type
 * @property float $amount
 * @property float $balance_after
 * @property Carbon|null $created_at
 */
class WalletLedger extends Model
{
    use HasFactory;

    protected $table = 'wallet_ledgers';

    protected $fillable = [
        'user_id',
        'amount',
        'type',
        'reference',
        'balance_after',
    ];

    protected function casts(): array
    {
        return [
            'type' => LedgerEntryType::class,
            'amount' => 'float',
            'balance_after' => 'float',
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
