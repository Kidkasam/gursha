<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use App\Modules\LedgerWallet\Controllers\WalletOverviewController;

Route::middleware('auth:sanctum')->prefix('api/wallet')->name('api.wallet.')->group(function () {
    Route::get('/', [WalletOverviewController::class, 'index'])->middleware('throttle:60,1')->name('overview');
});
