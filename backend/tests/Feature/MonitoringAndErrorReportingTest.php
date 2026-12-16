<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Shared\Support\ErrorReporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class MonitoringAndErrorReportingTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_error_endpoint_accepts_sanitized_runtime_report_and_notifies_webhook(): void
    {
        Cache::flush();
        Http::fake();
        config(['services.monitoring.error_webhook_url' => 'https://hooks.example.com/alerts']);

        $this->postJson('/api/monitoring/client-error', [
            'message' => 'Cannot read properties of undefined',
            'route' => '/advertiser',
            'component' => 'AdvertiserDashboard',
            'release' => '2026.12.15',
        ])->assertStatus(202)
            ->assertJsonPath('accepted', true);

        Http::assertSent(fn ($request) => $request->url() === 'https://hooks.example.com/alerts'
            && str_contains((string) ($request['text'] ?? ''), 'Frontend Error on /advertiser')
        );
    }

    public function test_server_throwable_reporter_deduplicates_webhook_bursts(): void
    {
        Cache::flush();
        Http::fake();
        config(['services.monitoring.error_webhook_url' => 'https://hooks.example.com/alerts']);

        $error = new RuntimeException('Simulated payment gateway timeout');
        ErrorReporter::reportThrowable($error);
        ErrorReporter::reportThrowable($error);

        Http::assertSentCount(1);
    }
}
