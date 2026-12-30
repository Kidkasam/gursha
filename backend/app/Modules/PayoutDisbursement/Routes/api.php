<?php

declare(strict_types=1);

use App\Modules\PayoutDisbursement\Controllers\AdminPayoutApprovalController;
use App\Modules\PayoutDisbursement\Controllers\PayoutWebhookController;
use App\Modules\PayoutDisbursement\Controllers\WithdrawalRequestController;
use Illuminate\Support\Facades\Route;

// Public payment gateway status callbacks (signed by HMAC and rate-limited)
Route::post('api/payouts/webhooks/{gateway}', [PayoutWebhookController::class, 'handle'])
    ->whereIn('gateway', ['chapa', 'santimpay'])
    ->middleware('throttle:webhooks')
    ->name('api.payouts.webhooks');

Route::prefix('api/payouts')->name('api.payouts.')->middleware(['api', 'auth:sanctum'])->group(function () {
    // Viewer cashout request (enforces 100 ETB gate, idempotency, and anti-DDoS throttling)
    Route::post('/withdraw', [WithdrawalRequestController::class, 'store'])
        ->middleware(['device.fingerprint:required', 'idempotent:required', 'throttle:payouts'])
        ->name('withdraw');

    // Admin-only payout queue & approval controls
    Route::middleware('admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/queue', [AdminPayoutApprovalController::class, 'index'])
            ->middleware('throttle:analytics')
            ->name('queue');
        Route::post('/batch/export', [AdminPayoutApprovalController::class, 'exportBatch'])
            ->middleware(['idempotent', 'throttle:analytics'])
            ->name('batch.export');
        Route::post('/batch/confirm', [AdminPayoutApprovalController::class, 'confirmBatch'])
            ->middleware(['idempotent', 'throttle:analytics'])
            ->name('batch.confirm');
        Route::post('/{id}/approve', [AdminPayoutApprovalController::class, 'approve'])
            ->whereNumber('id')
            ->middleware(['idempotent', 'throttle:admin-payouts'])
            ->name('approve');
        Route::post('/{id}/complete-manual', [AdminPayoutApprovalController::class, 'completeManual'])
            ->whereNumber('id')
            ->middleware(['idempotent', 'throttle:analytics'])
            ->name('completeManual');
        Route::post('/{id}/reject', [AdminPayoutApprovalController::class, 'reject'])
            ->whereNumber('id')
            ->middleware(['idempotent', 'throttle:admin-payouts'])
            ->name('reject');
    });
});
