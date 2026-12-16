<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Shared\Models\SupportTicket;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\ApiPagination;
use App\Shared\Support\SqlSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminSupportTicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = strtolower(trim((string) $request->query('status', 'all')));
        $topic = strtolower(trim((string) $request->query('topic', 'all')));
        $search = trim((string) $request->query('q', ''));
        $perPage = ApiPagination::resolvePerPage($request, 25);

        $query = SupportTicket::query()
            ->with(['user:id,name,phone,role', 'resolver:id,name'])
            ->latest('id');

        if (in_array($status, ['open', 'in_progress', 'resolved', 'closed'], true)) {
            $query->where('status', $status);
        }

        if (in_array($topic, ['viewer', 'payout', 'advertiser'], true)) {
            $query->where('topic', $topic);
        }

        if ($search !== '') {
            $pattern = SqlSearch::likePattern($search);
            $query->where(function ($sub) use ($pattern): void {
                $sub->whereRaw('LOWER(ticket_code) LIKE ?', [$pattern])
                    ->orWhereRaw('LOWER(name) LIKE ?', [$pattern])
                    ->orWhereRaw('LOWER(contact) LIKE ?', [$pattern])
                    ->orWhereRaw('LOWER(message) LIKE ?', [$pattern]);
            });
        }

        $paginator = $query->paginate($perPage);

        $summaryRow = SupportTicket::query()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('COALESCE(SUM(CASE WHEN status = ? THEN 1 ELSE 0 END), 0) as open', ['open'])
            ->selectRaw('COALESCE(SUM(CASE WHEN status = ? THEN 1 ELSE 0 END), 0) as in_progress', ['in_progress'])
            ->selectRaw('COALESCE(SUM(CASE WHEN status = ? THEN 1 ELSE 0 END), 0) as resolved', ['resolved'])
            ->selectRaw('COALESCE(SUM(CASE WHEN status = ? THEN 1 ELSE 0 END), 0) as closed', ['closed'])
            ->first();

        return response()->json([
            'data' => collect($paginator->items())->map(fn (SupportTicket $ticket): array => $this->formatTicket($ticket))->values(),
            'meta' => ApiPagination::meta($paginator),
            'summary' => [
                'total' => (int) ($summaryRow->total ?? 0),
                'open' => (int) ($summaryRow->open ?? 0),
                'in_progress' => (int) ($summaryRow->in_progress ?? 0),
                'resolved' => (int) ($summaryRow->resolved ?? 0),
                'closed' => (int) ($summaryRow->closed ?? 0),
            ],
        ], 200);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:open,in_progress,resolved,closed'],
            'admin_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $ticket = SupportTicket::findOrFail($id);
        $previousStatus = $ticket->status;
        $nextStatus = $validated['status'];
        $isResolvedState = in_array($nextStatus, ['resolved', 'closed'], true);

        $notes = array_key_exists('admin_notes', $validated)
            ? (trim((string) ($validated['admin_notes'] ?? '')) ?: null)
            : $ticket->admin_notes;

        $ticket->update([
            'status' => $nextStatus,
            'admin_notes' => $notes,
            'resolved_by' => $isResolvedState ? $request->user()->id : null,
            'resolved_at' => $isResolvedState ? ($ticket->resolved_at ?? now()) : null,
        ]);

        AuditLogger::record(
            action: 'SUPPORT_TICKET_UPDATED',
            targetType: SupportTicket::class,
            targetId: $ticket->id,
            payload: [
                'ticket_code' => $ticket->ticket_code,
                'from_status' => $previousStatus,
                'to_status' => $nextStatus,
            ],
            request: $request
        );

        $fresh = $ticket->fresh(['user:id,name,phone,role', 'resolver:id,name']);

        return response()->json([
            'message' => 'Support ticket updated successfully.',
            'data' => $this->formatTicket($fresh),
        ], 200);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatTicket(SupportTicket $ticket): array
    {
        return [
            'id' => $ticket->id,
            'ticket_code' => $ticket->ticket_code,
            'topic' => $ticket->topic,
            'name' => $ticket->name,
            'contact' => $ticket->contact,
            'message' => $ticket->message,
            'status' => $ticket->status,
            'admin_notes' => $ticket->admin_notes,
            'resolved_at' => $ticket->resolved_at?->toISOString(),
            'resolver_name' => $ticket->resolver?->name,
            'user' => $ticket->user ? [
                'id' => $ticket->user->id,
                'name' => $ticket->user->name,
                'phone' => $ticket->user->phone,
                'role' => $ticket->user->role instanceof \BackedEnum ? $ticket->user->role->value : $ticket->user->role,
            ] : null,
            'created_at' => $ticket->created_at?->toISOString(),
            'updated_at' => $ticket->updated_at?->toISOString(),
        ];
    }
}
