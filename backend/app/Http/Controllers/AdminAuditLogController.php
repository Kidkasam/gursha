<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Shared\Models\AuditLog;
use App\Shared\Support\ApiPagination;
use App\Shared\Support\SqlSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class AdminAuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $action = strtoupper(trim((string) $request->query('action', 'all')));
        $search = trim((string) $request->query('q', ''));
        $perPage = ApiPagination::resolvePerPage($request, 30);

        $query = AuditLog::query()
            ->with('user:id,name,phone,role')
            ->latest('id');

        if ($action !== '' && $action !== 'ALL') {
            $query->where('action', $action);
        }

        if ($search !== '') {
            $pattern = SqlSearch::likePattern($search);
            $query->where(function ($sub) use ($pattern): void {
                $sub->whereRaw('LOWER(action) LIKE ?', [$pattern])
                    ->orWhereRaw("LOWER(COALESCE(target_type, '')) LIKE ?", [$pattern])
                    ->orWhereRaw("LOWER(COALESCE(target_id, '')) LIKE ?", [$pattern])
                    ->orWhereRaw("LOWER(COALESCE(ip_address, '')) LIKE ?", [$pattern])
                    ->orWhereHas('user', function ($uq) use ($pattern): void {
                        $uq->whereRaw('LOWER(name) LIKE ?', [$pattern])
                            ->orWhereRaw('LOWER(phone) LIKE ?', [$pattern]);
                    });
            });
        }

        $paginator = $query->paginate($perPage);

        $actions = Cache::remember('admin:audit_log_actions', now()->addMinutes(5), static function (): array {
            return AuditLog::query()
                ->select('action')
                ->distinct()
                ->orderBy('action')
                ->pluck('action')
                ->values()
                ->all();
        });

        $rows = $paginator->getCollection()->map(static function (AuditLog $log): array {
            return [
                'id' => $log->id,
                'action' => $log->action,
                'target_type' => $log->target_type ? class_basename($log->target_type) : null,
                'target_id' => $log->target_id,
                'payload' => $log->payload ?? [],
                'ip_address' => $log->ip_address,
                'user_agent' => $log->user_agent,
                'actor' => $log->user ? [
                    'id' => $log->user->id,
                    'name' => $log->user->name,
                    'phone' => $log->user->phone,
                    'role' => $log->user->role instanceof \BackedEnum ? $log->user->role->value : $log->user->role,
                ] : null,
                'created_at' => $log->created_at?->toISOString(),
            ];
        })->values();

        return response()->json([
            'data' => $rows,
            'meta' => ApiPagination::meta($paginator),
            'actions' => $actions,
        ], 200);
    }
}
