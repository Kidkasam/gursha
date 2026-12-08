<?php

declare(strict_types=1);

use App\Modules\CampaignMedia\Controllers\CampaignDepositWebhookController;
use App\Modules\CampaignMedia\Controllers\CampaignFeedController;
use App\Modules\CampaignMedia\Controllers\CampaignManagementController;
use App\Modules\CampaignMedia\Controllers\VideoPlaybackTokenController;
use Illuminate\Support\Facades\Route;

// Public payment webhook for campaign escrow funding (Chapa / SantimPay)
Route::post('api/campaigns/webhooks/deposit/{gateway}', [CampaignDepositWebhookController::class, 'handle'])
    ->whereIn('gateway', ['chapa', 'santimpay'])
    ->middleware('throttle:webhooks')
    ->name('api.campaigns.webhooks.deposit');

Route::prefix('api/campaigns')->name('api.campaigns.')->middleware('api')->group(function () {
    Route::get('/feed', [CampaignFeedController::class, 'index'])
        ->middleware('throttle:campaign-feed')
        ->name('feed');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/manage', [CampaignManagementController::class, 'manage'])
            ->middleware('throttle:campaign-feed')
            ->name('manage');
        Route::post('/', [CampaignManagementController::class, 'store'])
            ->middleware('throttle:campaign-mutations')
            ->name('store');
        Route::post('/top-up', [CampaignManagementController::class, 'topUp'])
            ->middleware(['idempotent:required', 'throttle:campaign-mutations'])
            ->name('topUp');
        Route::post('/deposits/{reference}/verify', [CampaignManagementController::class, 'verifyDeposit'])
            ->middleware('throttle:campaign-mutations')
            ->name('deposits.verify');
        Route::patch('/{id}/status', [CampaignManagementController::class, 'updateStatus'])
            ->middleware('throttle:campaign-mutations')
            ->name('updateStatus');
        Route::post('/{id}/token', [VideoPlaybackTokenController::class, 'generate'])
            ->middleware('throttle:video-token')
            ->name('token');
    });
});
