<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use Illuminate\Cache\RateLimiter as CacheRateLimiter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RateLimitingAndHealthCheckTest extends TestCase
{
    use RefreshDatabase;

    private User $viewer;

    protected function setUp(): void
    {
        parent::setUp();
        RateLimiter::clear('sessions');
        RateLimiter::clear('payouts');
        RateLimiter::clear('campaign-feed');

        $this->viewer = User::forceCreate([
            'name' => 'Selamawit Desta',
            'phone' => '+251922334455',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);
    }

    public function test_healthz_endpoint_returns_healthy_status_and_services(): void
    {
        $response = $this->getJson('/healthz');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'healthy',
                'services' => [
                    'database' => 'connected',
                    'cache' => 'operational',
                ],
            ]);
    }

    public function test_api_health_endpoint_returns_healthy_status(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertStatus(200)
            ->assertHeader('X-Request-Id')
            ->assertJson([
                'status' => 'healthy',
                'services' => [
                    'database' => 'connected',
                    'cache' => 'operational',
                ],
            ]);

        $this->withHeaders(['X-Request-Id' => 'corr-trace-abc123'])
            ->getJson('/api/health')
            ->assertStatus(200)
            ->assertHeader('X-Request-Id', 'corr-trace-abc123');
    }

    public function test_api_healthz_alias_returns_healthy_status(): void
    {
        $response = $this->getJson('/api/healthz');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'healthy',
                'services' => [
                    'database' => 'connected',
                    'cache' => 'operational',
                ],
            ]);
    }

    public function test_up_endpoint_returns_up_status(): void
    {
        $response = $this->getJson('/up');

        $response->assertStatus(200)
            ->assertJson(['status' => 'up']);
    }

    public function test_payout_withdrawal_is_rate_limited_to_3_attempts_per_minute(): void
    {
        Sanctum::actingAs($this->viewer);

        // Attempt 1, 2, 3 should pass through rate limiter (may fail validation if invalid payload, but not 429)
        for ($i = 0; $i < 3; $i++) {
            $res = $this->withHeaders([
                'X-Idempotency-Key' => 'req-' . $i,
                'X-Device-Fingerprint' => 'fp_rate_limit_device_01',
            ])->postJson('/api/payouts/withdraw', [
                'amount' => 150,
                'payout_method' => 'telebirr',
                'account_identifier' => '0922334455',
            ]);

            $this->assertNotEquals(429, $res->status(), "Request {$i} should not be throttled");
        }

        // 4th request must be throttled with HTTP 429
        $throttled = $this->withHeaders([
            'X-Idempotency-Key' => 'req-blocked',
            'X-Device-Fingerprint' => 'fp_rate_limit_device_01',
        ])->postJson('/api/payouts/withdraw', [
            'amount' => 150,
            'payout_method' => 'telebirr',
            'account_identifier' => '0922334455',
        ]);

        $throttled->assertStatus(429);
        $this->assertStringContainsString('limit exceeded', $throttled->json('message'));
    }

    public function test_playback_sessions_start_is_rate_limited_to_10_attempts_per_minute(): void
    {
        Sanctum::actingAs($this->viewer);

        $campaign = Campaign::create([
            'advertiser_id' => $this->viewer->id,
            'title' => 'Rate Limit Test Campaign',
            'video_url' => 'https://stream.example.com/ad.mp4',
            'total_budget' => 1000.00,
            'remaining_budget' => 1000.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        // First 10 requests pass throttle
        for ($i = 0; $i < 10; $i++) {
            $res = $this->withHeaders([
                'X-Device-Fingerprint' => 'fp_rate_limit_device_01',
            ])->postJson('/api/sessions/start', [
                'campaign_id' => $campaign->id,
            ]);

            $this->assertNotEquals(429, $res->status(), "Session request {$i} should not be throttled");
        }

        // 11th request must be rejected with 429 Too Many Requests
        $throttled = $this->withHeaders([
            'X-Device-Fingerprint' => 'fp_rate_limit_device_01',
        ])->postJson('/api/sessions/start', [
            'campaign_id' => $campaign->id,
        ]);

        $throttled->assertStatus(429);
        $this->assertStringContainsString('Too many playback requests', $throttled->json('message'));
    }

    public function test_health_endpoint_hides_database_exception_details(): void
    {
        DB::shouldReceive('connection->getPdo')
            ->twice()
            ->andThrow(new \RuntimeException('SQLSTATE[08006] secret_internal_dsn'));

        foreach (['/api/health', '/healthz'] as $path) {
            $response = $this->getJson($path);

            $response->assertStatus(503)
                ->assertJsonPath('status', 'degraded')
                ->assertJsonPath('services.database', 'unreachable');

            $this->assertStringNotContainsString('secret_internal_dsn', (string) $response->getContent());
        }
    }

    public function test_trusted_proxy_resolves_forwarded_client_ip_for_rate_limiting(): void
    {
        $headersA = [
            'REMOTE_ADDR' => '127.0.0.1',
            'HTTP_X_FORWARDED_FOR' => '196.188.42.10',
        ];
        $headersB = [
            'REMOTE_ADDR' => '127.0.0.1',
            'HTTP_X_FORWARDED_FOR' => '196.188.42.11',
        ];

        for ($i = 0; $i < 5; $i++) {
            $this->call('POST', '/api/auth/forgot-password', ['email' => 'missing@example.com'], [], [], $headersA)
                ->assertStatus(200);
        }

        // Client A is throttled after 5 requests, while Client B via same reverse proxy is unaffected
        $this->call('POST', '/api/auth/forgot-password', ['email' => 'missing@example.com'], [], [], $headersA)
            ->assertStatus(429);

        $this->call('POST', '/api/auth/forgot-password', ['email' => 'missing@example.com'], [], [], $headersB)
            ->assertStatus(200);
    }

    public function test_named_rate_limiters_isolate_distinct_guest_routes_for_same_ip(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/forgot-password', [
                'email' => 'missing@example.com',
            ])->assertStatus(200);
        }

        // Exhausting forgot-password on 127.0.0.1 must throttle forgot-password only
        $this->postJson('/api/auth/forgot-password', [
            'email' => 'missing@example.com',
        ])->assertStatus(429);

        // Unrelated public/auth endpoints from the same IP must remain unaffected
        $this->postJson('/api/support/contact', [])->assertStatus(422);
        $this->postJson('/api/auth/login', [])->assertStatus(422);
        $this->postJson('/api/auth/register', [])->assertStatus(422);
    }

    public function test_client_error_monitoring_enforces_global_per_minute_webhook_cap(): void
    {
        config([
            'services.monitoring.error_webhook_url' => 'https://hooks.example.com/ops-alerts',
            'services.monitoring.client_error_webhook_limit_per_min' => 2,
        ]);

        Cache::flush();
        Http::fake([
            'https://hooks.example.com/*' => Http::response(['ok' => true], 200),
        ]);

        for ($i = 1; $i <= 4; $i++) {
            $this->postJson('/api/monitoring/client-error', [
                'message' => "Unique runtime exception #{$i}",
                'route' => '/feed',
                'component' => 'ErrorBoundary',
            ])->assertStatus(202);
        }

        // Only 2 outbound alert webhooks fired despite 4 unique error reports within the minute
        Http::assertSentCount(2);
    }

    public function test_client_error_webhook_cap_persists_bounded_ttl_and_recovers_after_counter_expiry(): void
    {
        $previousDefaultStore = config('cache.default');
        $originalLimiter = app(CacheRateLimiter::class);

        config([
            'cache.default' => 'database',
            'services.monitoring.error_webhook_url' => 'https://hooks.example.com/ops-alerts',
            'services.monitoring.client_error_webhook_limit_per_min' => 2,
        ]);

        Cache::forgetDriver(['database', 'array']);
        DB::table('cache')->delete();
        app()->instance(CacheRateLimiter::class, new CacheRateLimiter(Cache::store('database')));
        RateLimiter::clearResolvedInstances();

        Http::fake([
            'https://hooks.example.com/*' => Http::response(['ok' => true], 200),
        ]);

        try {
            $bucketKey = 'monitoring:client_webhook_global:' . now()->format('YmdHi');

            $this->postJson('/api/monitoring/client-error', [
                'message' => 'Database TTL test 1',
                'route' => '/feed',
                'component' => 'ErrorBoundary',
            ])->assertStatus(202);

            $rows = DB::table('cache')->get();
            $counterRow = $rows->first(fn ($row) => str_ends_with($row->key, $bucketKey));
            $timerRow = $rows->first(fn ($row) => str_ends_with($row->key, "{$bucketKey}:timer"));

            $this->assertNotNull($counterRow);
            $this->assertNotNull($timerRow);
            $this->assertGreaterThan(now()->timestamp, (int) $counterRow->expiration);
            $this->assertGreaterThan(now()->timestamp, (int) $timerRow->expiration);

            // Simulate counter key expiring mid-window right before the next increment
            DB::table('cache')->where('key', $counterRow->key)->delete();

            $this->postJson('/api/monitoring/client-error', [
                'message' => 'Database TTL test 2',
                'route' => '/feed',
                'component' => 'ErrorBoundary',
            ])->assertStatus(202);

            $recreatedCounter = DB::table('cache')->where('key', $counterRow->key)->first();
            $this->assertNotNull($recreatedCounter);
            $this->assertGreaterThan(now()->timestamp, (int) $recreatedCounter->expiration);
            Http::assertSentCount(2);
        } finally {
            DB::table('cache')->delete();
            config(['cache.default' => $previousDefaultStore]);
            app()->instance(CacheRateLimiter::class, $originalLimiter);
            RateLimiter::clearResolvedInstances();
            Cache::forgetDriver(['database', 'array']);
        }
    }
}
