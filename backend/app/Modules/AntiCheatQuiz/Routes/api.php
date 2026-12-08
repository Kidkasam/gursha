<?php

declare(strict_types=1);

use App\Modules\AntiCheatQuiz\Controllers\PlaybackSessionController;
use App\Modules\AntiCheatQuiz\Controllers\QuizVerificationController;
use Illuminate\Support\Facades\Route;

Route::prefix('api/sessions')->name('api.sessions.')->middleware(['api', 'auth:sanctum'])->group(function () {
    Route::post('/start', [PlaybackSessionController::class, 'start'])
        ->middleware(['ad.cap', 'device.fingerprint:required', 'throttle:sessions'])
        ->name('start');
    Route::post('/telemetry', [PlaybackSessionController::class, 'telemetry'])
        ->middleware(['device.fingerprint:required', 'throttle:session-telemetry'])
        ->name('telemetry');
    Route::post('/survey', [PlaybackSessionController::class, 'survey'])->middleware('throttle:sessions')->name('survey');
    Route::post('/verify', [QuizVerificationController::class, 'verify'])
        ->middleware(['device.fingerprint:required', 'idempotent', 'throttle:sessions'])
        ->name('verify');
});
