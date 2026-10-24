<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use App\Modules\AuthIdentity\Controllers\LoginController;
use App\Modules\AuthIdentity\Controllers\RegisterController;
use App\Modules\AuthIdentity\Controllers\PhoneOtpController;
use App\Modules\AuthIdentity\Controllers\ProfileDemographicsController;

Route::prefix('api/auth')->name('api.auth.')->group(function () {
    Route::post('/login', LoginController::class)->name('login');
    Route::post('/register', RegisterController::class)->name('register');
    Route::post('/otp/send', [PhoneOtpController::class, 'send'])->name('otp.send');
    Route::put('/demographics', [ProfileDemographicsController::class, 'update'])->name('demographics.update');
});
