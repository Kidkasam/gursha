<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Shared\Enums\LedgerEntryType;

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
}
