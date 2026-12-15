<?php

declare(strict_types=1);

namespace App\Shared\Models;

use App\Modules\AuthIdentity\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
