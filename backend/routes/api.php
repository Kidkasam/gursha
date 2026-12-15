<?php

use App\Http\Controllers\SupportTicketController;
use App\Shared\Support\HealthProbe;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/support/contact', [SupportTicketController::class, 'store'])
    ->middleware('throttle:support-contact')
    ->name('api.support.contact');

// Deep infrastructure health probe (accessible via /api/health and /api/healthz)
Route::match(['GET', 'HEAD'], '/health', $healthHandler = fn () => HealthProbe::response())->name('api.health');

Route::match(['GET', 'HEAD'], '/healthz', $healthHandler)->name('api.healthz');
