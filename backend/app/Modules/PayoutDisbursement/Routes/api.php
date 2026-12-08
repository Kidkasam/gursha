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
        Route::get('/queue', [AdminPayoutApprovalController::class, 'index'])->name('queue');
        Route::post('/{id}/approve', [AdminPayoutApprovalController::class, 'approve'])
            ->middleware(['idempotent', 'throttle:payouts'])
            ->name('approve');
        Route::post('/{id}/reject', [AdminPayoutApprovalController::class, 'reject'])
            ->middleware(['idempotent', 'throttle:payouts'])
            ->name('reject');
    });
});
