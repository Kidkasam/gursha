<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\CompilePlatformFinancialsAction;
use App\Modules\AnalyticsReporting\Models\AnalyticsReport;
use App\Shared\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    /**
     * GET /api/analytics/admin/overview?days=30
     * Returns platform margins, ad escrow totals, cashout metrics, real city reach, and daily series.
     */
    public function index(Request $request, CompilePlatformFinancialsAction $action): JsonResponse
    {
        $days = (int) $request->query('days', 30);
        $overview = $action->execute($days);

        return response()->json([
            'data' => $overview,
        ]);
    }

    /**
     * GET /api/analytics/admin/snapshots
     * Returns historical analytics snapshots stored in analytics_reports.
     */
    public function snapshots(Request $request): JsonResponse
    {
        $scope = strtolower(trim((string) $request->query('scope', 'platform')));
        $perPage = ApiPagination::resolvePerPage($request, 25);

        $paginator = AnalyticsReport::query()
            ->with('campaign:id,title,status')
            ->when($scope === 'platform', fn ($q) => $q->platformLevel())
            ->when($scope === 'campaigns', fn ($q) => $q->whereNotNull('campaign_id'))
            ->latest('id')
            ->paginate($perPage);

        return response()->json([
            'data' => $paginator->items(),
            'meta' => ApiPagination::meta($paginator),
        ]);
    }
}
