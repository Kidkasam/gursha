<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Shared\Models\SupportTicket;
use App\Shared\Rules\TurnstileRule;
use App\Shared\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SupportTicketController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'topic' => ['required', 'string', 'in:viewer,payout,advertiser'],
            'name' => ['required', 'string', 'max:120'],
            'contact' => ['required', 'string', 'max:160'],
            'message' => ['required', 'string', 'min:6', 'max:2000'],
            'turnstile_token' => [
                Rule::requiredIf(fn () => config('services.cloudflare.turnstile_enabled', true) && ! app()->runningUnitTests()),
                new TurnstileRule,
            ],
        ]);

        $ticketCode = 'GRS-' . Str::upper(Str::random(6));
        $userId = $request->user('sanctum')?->id;

        $ticket = SupportTicket::create([
            'ticket_code' => $ticketCode,
            'user_id' => $userId,
            'topic' => $validated['topic'],
            'name' => trim($validated['name']),
            'contact' => trim($validated['contact']),
            'message' => trim($validated['message']),
            'status' => 'open',
            'ip_address' => $request->ip(),
        ]);

        AuditLogger::record(
            action: 'SUPPORT_TICKET_CREATED',
            targetType: SupportTicket::class,
            targetId: $ticket->id,
            payload: [
                'ticket_code' => $ticketCode,
                'topic' => $ticket->topic,
            ],
            request: $request
        );

        return response()->json([
            'message' => 'Support request received cleanly.',
            'data' => [
                'id' => $ticket->id,
                'ticket_code' => $ticket->ticket_code,
                'topic' => $ticket->topic,
                'status' => $ticket->status,
            ],
        ], 201);
    }
}
