<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AnalyticsAndCampaignModerationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $advertiserA;
    private User $advertiserB;
    private User $viewer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::create([
            'name' => 'Platform Admin',
            'phone' => '+251911000001',
            'password' => bcrypt('secret123'),
            'role' => UserRole::ADMIN,
            'phone_verified_at' => now(),
        ]);

        $this->advertiserA = User::create([
            'name' => 'Advertiser Alpha',
            'phone' => '+251922000001',
            'password' => bcrypt('secret123'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $this->advertiserB = User::create([
            'name' => 'Advertiser Beta',
            'phone' => '+251922000002',
            'password' => bcrypt('secret123'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $this->viewer = User::create([
            'name' => 'Addis Viewer',
            'phone' => '+251911000099',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'city' => 'Addis Ababa',
            'phone_verified_at' => now(),
        ]);
    }

    public function test_admin_overview_returns_real_time_series_and_city_aggregates(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Telebirr 5G Launch',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 1000,
            'remaining_budget' => 900,
            'reward_per_view' => 5.0,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => true,
        ]);

        Sanctum::actingAs($this->advertiserA);
        $this->getJson('/api/analytics/admin/overview?days=7')->assertStatus(403);

        Sanctum::actingAs($this->admin);
        $res = $this->getJson('/api/analytics/admin/overview?days=7');
        $res->assertStatus(200)
            ->assertJsonPath('data.telemetry.demographics.cities.Addis Ababa', 1);

        $series = $res->json('data.time_series');
        $this->assertCount(7, $series);
        $this->assertEquals(1, array_sum(array_column($series, 'completed_views')));
    }

    public function test_campaign_analytics_returns_time_series_and_enforces_ownership(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Tomoca Roast',
            'video_url' => 'https://example.com/tomoca.mp4',
            'budget' => 500,
            'remaining_budget' => 500,
            'reward_per_view' => 2.5,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => true,
        ]);

        Sanctum::actingAs($this->advertiserB);
        $this->getJson("/api/analytics/campaign/{$campaign->id}?days=30")->assertStatus(403);

        Sanctum::actingAs($this->advertiserA);
        $res = $this->getJson("/api/analytics/campaign/{$campaign->id}?days=30");
        $res->assertStatus(200)
            ->assertJsonPath('data.completed_views', 1)
            ->assertJsonPath('data.demographics.cities.Addis Ababa', 1);

        $this->assertCount(10, $res->json('data.time_series'));
    }

    public function test_managed_campaigns_scoping_and_moderation_status_toggle(): void
    {
        $campA = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Alpha Draft Campaign',
            'video_url' => 'https://example.com/a.mp4',
            'budget' => 500,
            'remaining_budget' => 500,
            'reward_per_view' => 2.5,
            'status' => CampaignStatus::ACTIVE,
        ]);

        $campB = Campaign::create([
            'advertiser_id' => $this->advertiserB->id,
            'title' => 'Beta Depleted Campaign',
            'video_url' => 'https://example.com/b.mp4',
            'budget' => 200,
            'remaining_budget' => 0,
            'reward_per_view' => 2.5,
            'status' => CampaignStatus::DEPLETED,
        ]);

        // Advertiser A only sees own campaign
        Sanctum::actingAs($this->advertiserA);
        $this->getJson('/api/campaigns/manage')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $campA->id);

        // Advertiser B cannot pause Advertiser A's campaign
        Sanctum::actingAs($this->advertiserB);
        $this->patchJson("/api/campaigns/{$campA->id}/status", ['status' => 'paused'])
            ->assertStatus(403);

        // Admin sees all campaigns & can pause Alpha, but cannot activate depleted Beta
        Sanctum::actingAs($this->admin);
        $this->getJson('/api/campaigns/manage')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data');

        $this->patchJson("/api/campaigns/{$campA->id}/status", ['status' => 'paused'])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'paused');

        $this->patchJson("/api/campaigns/{$campB->id}/status", ['status' => 'active'])
            ->assertStatus(422);
    }
}
