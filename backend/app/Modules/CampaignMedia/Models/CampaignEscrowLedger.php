<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CampaignEscrowLedger extends Model
{
    public const TYPE_DEPOSIT = 'deposit';

    public const TYPE_REFUND = 'refund';

    public const TYPE_HOLD_FOR_MANUAL_REFUND = 'hold_for_manual_refund';

    protected $table = 'campaign_escrow_ledgers';

    protected $fillable = [
        'campaign_id',
        'advertiser_id',
        'campaign_deposit_id',
        'type',
        'amount',
        'currency',
        'reference',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
