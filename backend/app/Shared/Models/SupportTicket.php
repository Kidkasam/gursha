<?php

declare(strict_types=1);

namespace App\Shared\Models;

use Illuminate\Database\Eloquent\Model;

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
        'ip_address',
    ];
}
