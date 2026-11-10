<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use App\Modules\AntiCheatQuiz\Controllers\PlaybackSessionController;
use App\Modules\AntiCheatQuiz\Controllers\QuizVerificationController;

Route::prefix('api/sessions')->name('api.sessions.')->middleware('auth:sanctum')->group(function () {
    Route::post('/start', [PlaybackSessionController::class, 'start'])->middleware('ad.cap')->name('start');
    Route::post('/telemetry', [PlaybackSessionController::class, 'telemetry'])->name('telemetry');
    Route::post('/survey', [PlaybackSessionController::class, 'survey'])->name('survey');
    Route::post('/verify', [QuizVerificationController::class, 'verify'])->middleware('idempotent')->name('verify');
});
