<?php

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Production Container & Load Balancer Health Probe
Route::get('/healthz', function () {
    $dbOk = false;
    $dbMessage = 'connected';
    try {
        DB::connection()->getPdo();
        $dbOk = true;
    } catch (\Throwable $e) {
        $dbMessage = 'unreachable: ' . $e->getMessage();
    }

    $cacheOk = false;
    $cacheMessage = 'operational';
    try {
        Cache::put('health_probe', true, 10);
        $cacheOk = (bool) Cache::get('health_probe');
        if (!$cacheOk) {
            $cacheMessage = 'cache write/read failed';
        }
    } catch (\Throwable $e) {
        $cacheMessage = 'unreachable: ' . $e->getMessage();
    }

    $healthy = $dbOk && $cacheOk;

    return response()->json([
        'status'    => $healthy ? 'healthy' : 'degraded',
        'services'  => [
            'database' => $dbMessage,
            'cache'    => $cacheMessage,
        ],
        'timestamp' => now()->toIso8601String(),
    ], $healthy ? 200 : 503);
})->name('healthz');

Route::get('/up', function () {
    return response()->json(['status' => 'up'], 200);
});

