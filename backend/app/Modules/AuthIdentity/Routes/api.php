<?php

declare(strict_types=1);

use App\Modules\AuthIdentity\Controllers\AdminUserController;
use App\Modules\AuthIdentity\Controllers\AdvertiserKybController;
use App\Modules\AuthIdentity\Controllers\EmailVerificationController;
use App\Modules\AuthIdentity\Controllers\LoginController;
use App\Modules\AuthIdentity\Controllers\PasswordRecoveryController;
use App\Modules\AuthIdentity\Controllers\PhoneOtpController;
use App\Modules\AuthIdentity\Controllers\ProfileDemographicsController;
use App\Modules\AuthIdentity\Controllers\RegisterController;
use App\Modules\AuthIdentity\Controllers\TelegramAuthController;
use App\Modules\AuthIdentity\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

Route::post('api/auth/telegram/webhook', [TelegramAuthController::class, 'webhook'])
    ->middleware('throttle:auth-telegram-webhook')
    ->name('api.auth.telegram.webhook');

Route::prefix('api/auth')->name('api.auth.')->middleware('api')->group(function () {
    Route::post('/register', RegisterController::class)->middleware('throttle:auth-register')->name('register');
    Route::post('/login', LoginController::class)->middleware('throttle:auth-login')->name('login');
    Route::post('/forgot-password', [PasswordRecoveryController::class, 'forgot'])->middleware('throttle:auth-forgot-password')->name('password.forgot');
    Route::post('/reset-password', [PasswordRecoveryController::class, 'reset'])->middleware('throttle:auth-reset-password')->name('password.reset');
    Route::post('/email/verify', [EmailVerificationController::class, 'verify'])->middleware('throttle:auth-reset-password')->name('email.verify');
    Route::post('/telegram/start', [TelegramAuthController::class, 'start'])->middleware('throttle:auth-telegram-start')->name('telegram.start');
    Route::get('/telegram/status', [TelegramAuthController::class, 'status'])->middleware('throttle:auth-telegram-status')->name('telegram.status');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/otp/send', [PhoneOtpController::class, 'send'])->middleware('throttle:auth-otp-send')->name('otp.send');
        Route::post('/otp/verify', [PhoneOtpController::class, 'verify'])->middleware('throttle:auth-otp-verify')->name('otp.verify');
        Route::get('/me', function (Request $request) {
            return response()->json([
                'data' => new UserResource($request->user()),
            ]);
        })->middleware('throttle:auth-me')->name('me');

        Route::post('/logout', function (Request $request) {
            $user = $request->user();
            if ($user && method_exists($user, 'currentAccessToken') && $user->currentAccessToken() && method_exists($user->currentAccessToken(), 'delete')) {
                $user->currentAccessToken()->delete();
            }

            if (Auth::guard('web')->check()) {
                Auth::guard('web')->logout();
            }

            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return response()->json([
                'message' => 'Logged out successfully.',
            ], 200);
        })->middleware('throttle:auth-logout')->name('logout');

        Route::put('/demographics', [ProfileDemographicsController::class, 'update'])
            ->middleware('throttle:auth-demographics')
            ->name('demographics.update');
        Route::post('/advertiser/kyb', [AdvertiserKybController::class, 'submit'])
            ->middleware('throttle:campaign-mutations')
            ->name('advertiser.kyb.submit');
        Route::get('/advertiser/kyb/{id}/document', [AdvertiserKybController::class, 'showDocument'])
            ->whereNumber('id')
            ->middleware('throttle:kyb-document')
            ->name('advertiser.kyb.document');
        Route::post('/email/verification-notification', [EmailVerificationController::class, 'send'])->middleware('throttle:auth-forgot-password')->name('email.send');
        Route::post('/change-password', [PasswordRecoveryController::class, 'changePassword'])->middleware('throttle:auth-change-password')->name('password.change');

        Route::middleware(['admin', 'throttle:analytics'])->prefix('admin/users')->name('admin.users.')->group(function () {
            Route::get('/', [AdminUserController::class, 'index'])->name('index');
            Route::patch('/{id}/role', [AdminUserController::class, 'updateRole'])->name('role');
            Route::patch('/{id}/suspension', [AdminUserController::class, 'updateSuspension'])->name('suspension');
            Route::patch('/{id}/kyb', [AdminUserController::class, 'reviewKyb'])->whereNumber('id')->name('kyb');
        });
    });
});
