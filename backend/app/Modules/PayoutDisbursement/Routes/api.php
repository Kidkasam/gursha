<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use App\Modules\PayoutDisbursement\Controllers\WithdrawalRequestController;
use App\Modules\PayoutDisbursement\Controllers\AdminPayoutApprovalController;

Route::prefix('api/payouts')->name('api.payouts.')->group(function () {
    Route::post('/withdraw', [WithdrawalRequestController::class, 'store'])->name('withdraw');
    Route::get('/admin/queue', [AdminPayoutApprovalController::class, 'index'])->name('admin.queue');
    Route::post('/admin/{id}/approve', [AdminPayoutApprovalController::class, 'approve'])->name('admin.approve');
    Route::post('/admin/{id}/reject', [AdminPayoutApprovalController::class, 'reject'])->name('admin.reject');
});
