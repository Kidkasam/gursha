<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Models;

use App\Modules\AuthIdentity\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
        'bank_provider',
        'status',
        'checkout_url',
        'proof_note',
        'admin_note',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'completed_at' => 'datetime',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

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
