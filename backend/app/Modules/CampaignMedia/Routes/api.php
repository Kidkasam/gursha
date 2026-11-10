<?php

declare(strict_types=1);

use App\Modules\CampaignMedia\Controllers\CampaignDepositWebhookController;
use App\Modules\CampaignMedia\Controllers\CampaignFeedController;
use App\Modules\CampaignMedia\Controllers\CampaignManagementController;
use App\Modules\CampaignMedia\Controllers\VideoPlaybackTokenController;
use Illuminate\Support\Facades\Route;

Route::prefix('api/campaigns')->name('api.campaigns.')->group(function () {
    Route::get('/feed', [CampaignFeedController::class, 'index'])->name('feed');

    // Public payment webhook for campaign escrow funding (Chapa / SantimPay)
    Route::post('/webhooks/deposit/{gateway}', [CampaignDepositWebhookController::class, 'handle'])->name('webhooks.deposit');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/', [CampaignManagementController::class, 'store'])->name('store');
        Route::post('/top-up', [CampaignManagementController::class, 'topUp'])->middleware('idempotent')->name('topUp');
        Route::post('/{id}/token', [VideoPlaybackTokenController::class, 'generate'])->name('token');
    });
});
