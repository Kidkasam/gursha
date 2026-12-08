<?php

declare(strict_types=1);

use App\Modules\LedgerWallet\Controllers\WalletOverviewController;
use Illuminate\Support\Facades\Route;

Route::middleware(['api', 'auth:sanctum'])->prefix('api/wallet')->name('api.wallet.')->group(function () {
    Route::get('/', [WalletOverviewController::class, 'index'])->middleware('throttle:wallet-overview')->name('overview');
});
