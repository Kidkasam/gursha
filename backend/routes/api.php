<?php

use App\Http\Controllers\SupportTicketController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/support/contact', [SupportTicketController::class, 'store'])
    ->middleware('throttle:support-contact')
    ->name('api.support.contact');

// Deep infrastructure health probe (accessible via /api/health and /api/healthz)
Route::match(['GET', 'HEAD'], '/health', $healthHandler = function () {
    $dbOk = false;
    $dbMessage = 'connected';
    try {
        DB::connection()->getPdo();
        $dbOk = true;
    } catch (Throwable $e) {
        Log::error('Health probe database error', ['error' => $e->getMessage()]);
        $dbMessage = 'unreachable';
    }

    $cacheOk = false;
    $cacheMessage = 'operational';
    try {
        Cache::put('health_probe', true, 10);
        $cacheOk = (bool) Cache::get('health_probe');
        if (! $cacheOk) {
            $cacheMessage = 'cache write/read failed';
        }
    } catch (Throwable) {
        $cacheMessage = 'unreachable';
    }

    $healthy = $dbOk && $cacheOk;

    return response()->json([
        'status' => $healthy ? 'healthy' : 'degraded',
        'services' => [
            'database' => $dbMessage,
            'cache' => $cacheMessage,
        ],
        'timestamp' => now()->toIso8601String(),
    ], $healthy ? 200 : 503);
})->name('api.health');

Route::match(['GET', 'HEAD'], '/healthz', $healthHandler)->name('api.healthz');
