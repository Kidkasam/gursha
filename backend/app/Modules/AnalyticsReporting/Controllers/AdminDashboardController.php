<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\CompilePlatformFinancialsAction;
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
}
