<?php

declare(strict_types=1);

namespace App\Shared\Models;

use App\Modules\AuthIdentity\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property Carbon|null $resolved_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class SupportTicket extends Model
{
    protected $fillable = [
        'ticket_code',
        'user_id',
        'topic',
        'name',
        'contact',
        'message',
        'status',
        'admin_notes',
        'resolved_by',
        'resolved_at',
        'ip_address',
    ];

    protected function casts(): array
    {
        return [
            'resolved_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
