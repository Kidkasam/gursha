<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Models;

use App\Modules\AuthIdentity\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 */
class CampaignDeposit extends Model
{
    use HasFactory;

    protected $fillable = [
        'campaign_id',
        'advertiser_id',
        'reference',
        'amount',
        'gateway',
        'gateway_reference',
        'canonical_gateway_reference',
        'bank_provider',
        'status',
        'checkout_url',
        'proof_note',
        'admin_note',
        'completed_at',
    ];

    protected static function booted(): void
    {
        static::saving(function (self $deposit): void {
            if ($deposit->gateway === 'manual_bank' && $deposit->gateway_reference !== null) {
                $canonical = self::canonicalizeBankReference((string) $deposit->gateway_reference);
                $deposit->canonical_gateway_reference = $canonical !== '' ? $canonical : null;
            }
        });
    }

    public static function canonicalizeBankReference(?string $reference): string
    {
        return strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', (string) $reference));
    }

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'completed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function advertiser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'advertiser_id');
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }
}
