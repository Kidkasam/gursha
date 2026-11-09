<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Deep infrastructure health probe
Route::get('/health', function () {
    $dbOk = false;
    try {
        DB::connection()->getPdo();
        $dbOk = true;
    } catch (\Throwable) {}

    $cacheOk = false;
    try {
        Cache::put('health_probe', true, 10);
        $cacheOk = (bool) Cache::get('health_probe');
    } catch (\Throwable) {}

    $healthy = $dbOk && $cacheOk;

    return response()->json([
        'status'    => $healthy ? 'healthy' : 'degraded',
        'database'  => $dbOk ? 'connected' : 'unreachable',
        'cache'     => $cacheOk ? 'operational' : 'unreachable',
        'timestamp' => now()->toIso8601String(),
    ], $healthy ? 200 : 503);
});
