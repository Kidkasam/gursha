<?php

declare(strict_types=1);

use App\Modules\AuthIdentity\Controllers\LoginController;
use App\Modules\AuthIdentity\Controllers\PhoneOtpController;
use App\Modules\AuthIdentity\Controllers\ProfileDemographicsController;
use App\Modules\AuthIdentity\Controllers\RegisterController;
use App\Modules\AuthIdentity\Controllers\TelegramAuthController;
use App\Modules\AuthIdentity\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('api/auth')->name('api.auth.')->group(function () {
    Route::post('/register', RegisterController::class)->name('register');
    Route::post('/login', LoginController::class)->middleware('throttle:10,1')->name('login');
    Route::post('/otp/send', [PhoneOtpController::class, 'send'])->middleware('throttle:5,1')->name('otp.send');
    Route::post('/otp/verify', [PhoneOtpController::class, 'verify'])->middleware('throttle:5,1')->name('otp.verify');
    Route::post('/telegram/start', [TelegramAuthController::class, 'start'])->middleware('throttle:5,1')->name('telegram.start');
    Route::get('/telegram/status', [TelegramAuthController::class, 'status'])->middleware('throttle:30,1')->name('telegram.status');
    Route::post('/telegram/webhook', [TelegramAuthController::class, 'webhook'])->middleware('throttle:60,1')->name('telegram.webhook');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', function (Request $request) {
            return response()->json([
                'data' => new UserResource($request->user()),
            ]);
        })->name('me');

        Route::post('/logout', function (Request $request) {
            $user = $request->user();
            if ($user && method_exists($user, 'currentAccessToken') && $user->currentAccessToken()) {
                $user->currentAccessToken()->delete();
            }

            return response()->json([
                'message' => 'Logged out successfully.',
            ], 200);
        })->name('logout');

        Route::put('/demographics', [ProfileDemographicsController::class, 'update'])->name('demographics.update');
    });
});
