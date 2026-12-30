<?php

use App\Http\Middleware\AttachCorrelationId;
use App\Http\Middleware\EnforceDailyAdCap;
use App\Http\Middleware\EnsureIdempotency;
use App\Http\Middleware\EnsureSessionMatchesPassword;
use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Middleware\VerifyDeviceFingerprint;
use App\Modules\AuthIdentity\Actions\VerifyDeviceFingerprintAction;
use App\Shared\Support\ErrorReporter;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $trustedProxies = array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('TRUSTED_PROXIES', '127.0.0.1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16'))
        )));
        $middleware->trustProxies(at: count($trustedProxies) === 1 && $trustedProxies[0] === '*' ? '*' : $trustedProxies);
        $middleware->append(AttachCorrelationId::class);
        $middleware->encryptCookies(except: [
            VerifyDeviceFingerprintAction::DEVICE_ATTESTATION_COOKIE,
        ]);
        $middleware->statefulApi();
        $middleware->redirectGuestsTo(static fn (): ?string => null);
        $middleware->appendToGroup('api', EnsureSessionMatchesPassword::class);
        $middleware->alias([
            'admin' => EnsureUserIsAdmin::class,
            'ad.cap' => EnforceDailyAdCap::class,
            'idempotent' => EnsureIdempotency::class,
            'device.fingerprint' => VerifyDeviceFingerprint::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(static function (Request $request, Throwable $e): bool {
            return $request->is('api/*') || $request->expectsJson();
        });

        $exceptions->report(function (Throwable $e): void {
            if ($e instanceof ValidationException
                || $e instanceof AuthenticationException
                || $e instanceof HttpExceptionInterface) {
                return;
            }

            $request = app()->bound('request') ? request() : null;
            ErrorReporter::reportThrowable($e, $request instanceof Request ? $request : null);
        });

        $exceptions->render(function (PostTooLargeException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                $limit = ini_get('post_max_size') ?: (ini_get('upload_max_filesize') ?: '40M');

                return response()->json([
                    'message' => "Uploaded file exceeds the server limit ({$limit}). Please upload a smaller file.",
                ], 413);
            }

            return null;
        });
    })->create();
