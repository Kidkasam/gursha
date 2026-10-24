<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\CompilePlatformFinancialsAction;
use Illuminate\Http\JsonResponse;

class AdminDashboardController extends Controller
{
    public function index(CompilePlatformFinancialsAction $action): JsonResponse
    {
        // TODO: Return admin overview stats
        return response()->json([]);
    }
}
