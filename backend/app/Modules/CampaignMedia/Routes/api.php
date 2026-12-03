<?php

declare(strict_types=1);

use App\Modules\CampaignMedia\Controllers\CampaignDepositWebhookController;
use App\Modules\CampaignMedia\Controllers\CampaignFeedController;
use App\Modules\CampaignMedia\Controllers\CampaignManagementController;
use App\Modules\CampaignMedia\Controllers\VideoPlaybackTokenController;
use Illuminate\Support\Facades\Route;

Route::prefix('api/campaigns')->name('api.campaigns.')->group(function () {
    Route::get('/feed', [CampaignFeedController::class, 'index'])
        ->middleware('throttle:campaign-feed')
        ->name('feed');

    // Public payment webhook for campaign escrow funding (Chapa / SantimPay)
    Route::post('/webhooks/deposit/{gateway}', [CampaignDepositWebhookController::class, 'handle'])
        ->middleware('throttle:webhooks')
        ->name('webhooks.deposit');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/manage', [CampaignManagementController::class, 'manage'])
            ->middleware('throttle:campaign-feed')
            ->name('manage');
        Route::post('/', [CampaignManagementController::class, 'store'])
            ->middleware('throttle:campaign-mutations')
            ->name('store');
        Route::post('/top-up', [CampaignManagementController::class, 'topUp'])
            ->middleware(['idempotent', 'throttle:campaign-mutations'])
            ->name('topUp');
        Route::post('/deposits/{reference}/verify', [CampaignManagementController::class, 'verifyDeposit'])
            ->middleware('throttle:campaign-mutations')
            ->name('deposits.verify');
        Route::patch('/{id}/status', [CampaignManagementController::class, 'updateStatus'])
            ->middleware('throttle:campaign-mutations')
            ->name('updateStatus');
        Route::post('/{id}/token', [VideoPlaybackTokenController::class, 'generate'])
            ->middleware('throttle:20,1')
            ->name('token');
    });
});
