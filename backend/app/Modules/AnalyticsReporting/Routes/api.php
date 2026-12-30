<?php

declare(strict_types=1);

use App\Modules\AnalyticsReporting\Controllers\AdminDashboardController;
use App\Modules\AnalyticsReporting\Controllers\AdvertiserAnalyticsController;
use App\Modules\AnalyticsReporting\Controllers\LeadsExportController;
use Illuminate\Support\Facades\Route;

Route::prefix('api/analytics')->name('api.analytics.')->middleware(['api', 'auth:sanctum'])->group(function () {
    // Authenticated advertiser analytics & leads export
    Route::get('/campaign/{id}', [AdvertiserAnalyticsController::class, 'show'])
        ->middleware('throttle:analytics')
        ->name('campaign');
    Route::get('/campaign/{id}/leads/csv', [LeadsExportController::class, 'export'])
        ->middleware('throttle:analytics-csv')
        ->name('leads.csv');

    // Admin-only platform metrics overview & snapshot history
    Route::middleware(['admin', 'throttle:analytics'])->prefix('admin')->name('admin.')->group(function () {
        Route::get('/overview', [AdminDashboardController::class, 'index'])->name('overview');
        Route::get('/snapshots', [AdminDashboardController::class, 'snapshots'])->name('snapshots');
    });
});
