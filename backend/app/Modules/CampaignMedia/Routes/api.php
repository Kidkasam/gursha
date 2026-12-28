<?php

declare(strict_types=1);

use App\Modules\CampaignMedia\Controllers\AdminDepositApprovalController;
use App\Modules\CampaignMedia\Controllers\CampaignDepositWebhookController;
use App\Modules\CampaignMedia\Controllers\CampaignFeedController;
use App\Modules\CampaignMedia\Controllers\CampaignManagementController;
use App\Modules\CampaignMedia\Controllers\CampaignMediaUploadController;
use App\Modules\CampaignMedia\Controllers\VideoPlaybackStreamController;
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

    // HMAC-signed internal video stream endpoint (supports HTTP Byte-Range scrubbing guard)
    Route::get('/{id}/stream', [VideoPlaybackStreamController::class, 'stream'])
        ->whereNumber('id')
        ->middleware('throttle:video-stream')
        ->name('stream');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/manage', [CampaignManagementController::class, 'manage'])
            ->middleware('throttle:campaign-feed')
            ->name('manage');
        Route::post('/media', [CampaignMediaUploadController::class, 'store'])
            ->middleware('throttle:campaign-mutations')
            ->name('media.upload');
        Route::post('/', [CampaignManagementController::class, 'store'])
            ->middleware(['idempotent', 'throttle:campaign-mutations'])
            ->name('store');
        Route::post('/top-up', [CampaignManagementController::class, 'topUp'])
            ->middleware(['idempotent:required', 'throttle:campaign-mutations'])
            ->name('topUp');
        Route::post('/deposits/{reference}/verify', [CampaignManagementController::class, 'verifyDeposit'])
            ->middleware('throttle:campaign-mutations')
            ->name('deposits.verify');
        Route::patch('/{id}/status', [CampaignManagementController::class, 'updateStatus'])
            ->whereNumber('id')
            ->middleware('throttle:campaign-mutations')
            ->name('updateStatus');
        Route::post('/{id}/review', [CampaignManagementController::class, 'review'])
            ->whereNumber('id')
            ->middleware(['admin', 'throttle:campaign-mutations'])
            ->name('review');
        Route::post('/{id}/close', [CampaignManagementController::class, 'close'])
            ->whereNumber('id')
            ->middleware('throttle:campaign-mutations')
            ->name('close');
        Route::post('/{id}/token', [VideoPlaybackTokenController::class, 'generate'])
            ->whereNumber('id')
            ->middleware('throttle:video-token')
            ->name('token');

        Route::middleware(['admin', 'throttle:analytics'])->prefix('admin/deposits')->name('admin.deposits.')->group(function () {
            Route::get('/', [AdminDepositApprovalController::class, 'index'])->name('index');
            Route::post('/{id}/auto-verify', [AdminDepositApprovalController::class, 'autoVerify'])
                ->whereNumber('id')
                ->middleware(['idempotent', 'throttle:campaign-mutations'])
                ->name('autoVerify');
            Route::post('/{id}/approve', [AdminDepositApprovalController::class, 'approve'])
                ->whereNumber('id')
                ->middleware(['idempotent', 'throttle:campaign-mutations'])
                ->name('approve');
            Route::post('/{id}/reject', [AdminDepositApprovalController::class, 'reject'])
                ->whereNumber('id')
                ->middleware(['idempotent', 'throttle:campaign-mutations'])
                ->name('reject');
        });
    });
});
