<?php

use App\Shared\Support\HealthProbe;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Production Container & Load Balancer Health Probe
Route::match(['GET', 'HEAD'], '/healthz', fn () => HealthProbe::response())->name('healthz');

Route::get('/up', function () {
    return response()->json(['status' => 'up'], 200);
});

