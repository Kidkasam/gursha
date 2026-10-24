<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use App\Modules\CampaignMedia\Controllers\CampaignFeedController;
use App\Modules\CampaignMedia\Controllers\CampaignManagementController;
use App\Modules\CampaignMedia\Controllers\VideoPlaybackTokenController;

Route::prefix('api/campaigns')->name('api.campaigns.')->group(function () {
    Route::get('/feed', [CampaignFeedController::class, 'index'])->name('feed');
    Route::post('/', [CampaignManagementController::class, 'store'])->name('store');
    Route::post('/top-up', [CampaignManagementController::class, 'topUp'])->name('topUp');
    Route::post('/{id}/token', [VideoPlaybackTokenController::class, 'generate'])->name('token');
});
