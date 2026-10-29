<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\CompilePlatformFinancialsAction;
use Illuminate\Http\JsonResponse;

class AdminDashboardController extends Controller
{
    /**
     * GET /api/analytics/admin/overview
     * Returns platform margins, ad escrow totals, cashout metrics, and antifraud controls.
     */
    public function index(CompilePlatformFinancialsAction $action): JsonResponse
    {
        $overview = $action->execute();

        return response()->json([
            'data' => $overview,
        ]);
    }
}
