<?php

declare(strict_types=1);

use App\Modules\PayoutDisbursement\Controllers\AdminPayoutApprovalController;
use App\Modules\PayoutDisbursement\Controllers\WithdrawalRequestController;
use Illuminate\Support\Facades\Route;

Route::prefix('api/payouts')->name('api.payouts.')->middleware('auth:sanctum')->group(function () {
    // Viewer cashout request (enforces 100 ETB gate and idempotency)
    Route::post('/withdraw', [WithdrawalRequestController::class, 'store'])->middleware('idempotent')->name('withdraw');

    // Admin-only payout queue & approval controls
    Route::middleware('admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/queue', [AdminPayoutApprovalController::class, 'index'])->name('queue');
        Route::post('/{id}/approve', [AdminPayoutApprovalController::class, 'approve'])->name('approve');
        Route::post('/{id}/reject', [AdminPayoutApprovalController::class, 'reject'])->name('reject');
    });
});
