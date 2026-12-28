<?php

use App\Http\Controllers\AdminAuditLogController;
use App\Http\Controllers\AdminSupportTicketController;
use App\Http\Controllers\MonitoringController;
use App\Http\Controllers\SupportTicketController;
use App\Modules\AuthIdentity\Resources\UserResource;
use App\Shared\Support\HealthProbe;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return response()->json([
        'data' => new UserResource($request->user()),
    ]);
})->middleware(['auth:sanctum', 'throttle:auth-me']);

Route::post('/support/contact', [SupportTicketController::class, 'store'])
    ->middleware('throttle:support-contact')
    ->name('api.support.contact');

Route::post('/monitoring/client-error', [MonitoringController::class, 'storeClientError'])
    ->middleware('throttle:20,1')
    ->name('api.monitoring.clientError');

Route::middleware(['auth:sanctum', 'admin', 'throttle:analytics'])->prefix('admin')->name('api.admin.')->group(function () {
    Route::get('/support-tickets', [AdminSupportTicketController::class, 'index'])->name('tickets.index');
    Route::patch('/support-tickets/{id}', [AdminSupportTicketController::class, 'update'])->name('tickets.update');
    Route::get('/audit-logs', [AdminAuditLogController::class, 'index'])->name('audit.index');
});

// Deep infrastructure health probe (accessible via /api/health and /api/healthz)
Route::match(['GET', 'HEAD'], '/health', $healthHandler = fn () => HealthProbe::response())->name('api.health');

Route::match(['GET', 'HEAD'], '/healthz', $healthHandler)->name('api.healthz');
