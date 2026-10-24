<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use App\Modules\AnalyticsReporting\Controllers\AdvertiserAnalyticsController;
use App\Modules\AnalyticsReporting\Controllers\AdminDashboardController;
use App\Modules\AnalyticsReporting\Controllers\LeadsExportController;

Route::prefix('api/analytics')->name('api.analytics.')->group(function () {
    Route::get('/campaign/{id}', [AdvertiserAnalyticsController::class, 'show'])->name('campaign');
    Route::get('/admin/overview', [AdminDashboardController::class, 'index'])->name('admin.overview');
    Route::get('/campaign/{id}/leads/csv', [LeadsExportController::class, 'export'])->name('leads.csv');
});
