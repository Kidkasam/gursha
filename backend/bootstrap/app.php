<?php

use App\Http\Middleware\AttachCorrelationId;
use App\Http\Middleware\EnforceDailyAdCap;
use App\Http\Middleware\EnsureIdempotency;
use App\Http\Middleware\EnsureSessionMatchesPassword;
use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Middleware\VerifyDeviceFingerprint;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(AttachCorrelationId::class);
        $middleware->statefulApi();
        $middleware->appendToGroup('api', EnsureSessionMatchesPassword::class);
        $middleware->alias([
            'admin' => EnsureUserIsAdmin::class,
            'ad.cap' => EnforceDailyAdCap::class,
            'idempotent' => EnsureIdempotency::class,
            'device.fingerprint' => VerifyDeviceFingerprint::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
