<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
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

        $this->admin = User::forceCreate([
            'name' => 'Platform Admin',
            'phone' => '+251911000001',
            'password' => bcrypt('secret123'),
            'role' => UserRole::ADMIN,
            'phone_verified_at' => now(),
        ]);

        $this->advertiserA = User::forceCreate([
            'name' => 'Advertiser Alpha',
            'phone' => '+251922000001',
            'password' => bcrypt('secret123'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $this->advertiserB = User::forceCreate([
            'name' => 'Advertiser Beta',
            'phone' => '+251922000002',
            'password' => bcrypt('secret123'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $this->viewer = User::forceCreate([
            'name' => 'Addis Viewer',
            'phone' => '+251911000099',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'city' => 'Addis Ababa',
            'gender' => 'male',
            'birth_date' => now()->subYears(28)->toDateString(),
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

    public function test_campaign_analytics_returns_demographics_outcomes_retention_and_enforces_ownership(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Tomoca Roast',
            'video_url' => 'https://example.com/tomoca.mp4',
            'budget' => 500,
            'remaining_budget' => 480,
            'reward_per_view' => 5.0,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        $viewerYoungFemale = User::forceCreate([
            'name' => 'Selam Hawassa',
            'phone' => '+251911000102',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'city' => 'Hawassa',
            'gender' => 'female',
            'birth_date' => now()->subYears(21)->toDateString(),
            'phone_verified_at' => now(),
        ]);

        $viewerOlderFemale = User::forceCreate([
            'name' => 'Tigist Adama',
            'phone' => '+251911000103',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'city' => 'Adama',
            'gender' => 'female',
            'birth_date' => now()->subYears(39)->toDateString(),
            'phone_verified_at' => now(),
        ]);

        $viewerFlaggedMale = User::forceCreate([
            'name' => 'Dawit Dire',
            'phone' => '+251911000104',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'city' => 'Dire Dawa',
            'gender' => 'male',
            'birth_date' => now()->subYears(48)->toDateString(),
            'phone_verified_at' => now(),
        ]);

        // 1. Male 25-34 verified pass
        AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => true,
        ]);

        // 2. Female 18-24 verified pass + survey intent
        AdInteraction::create([
            'user_id' => $viewerYoungFemale->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => true,
        ]);
        SurveyResponse::create([
            'user_id' => $viewerYoungFemale->id,
            'campaign_id' => $campaign->id,
            'question' => 'Would you try this brand?',
            'selected_answer' => 'Likely to Try',
        ]);

        // 3. Female 35-44 completed video but failed quiz
        AdInteraction::create([
            'user_id' => $viewerOlderFemale->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => false,
        ]);

        // 4. Male 45+ flagged anti-cheat seek attempt (dropped at 12s)
        AdInteraction::create([
            'user_id' => $viewerFlaggedMale->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 12.0,
            'completed' => false,
            'quiz_passed' => false,
            'telemetry_flags' => ['seek_violation' => true],
        ]);

        Sanctum::actingAs($this->advertiserB);
        $this->getJson("/api/analytics/campaign/{$campaign->id}?days=30")->assertStatus(403);

        Sanctum::actingAs($this->advertiserA);
        $res = $this->getJson("/api/analytics/campaign/{$campaign->id}?days=30");
        $res->assertStatus(200)
            ->assertJsonPath('data.total_views', 4)
            ->assertJsonPath('data.completed_views', 3)
            ->assertJsonPath('data.quiz_passed_count', 2)
            ->assertJsonPath('data.outcomes.verified_passed', 2)
            ->assertJsonPath('data.outcomes.quiz_failed', 1)
            ->assertJsonPath('data.outcomes.flagged_anti_cheat', 1)
            ->assertJsonPath('data.outcomes.dropped_early', 0)
            ->assertJsonPath('data.financial_summary.settled_spend', 10)
            ->assertJsonPath('data.financial_summary.wasted_spend_avoided', 10)
            ->assertJsonPath('data.financial_summary.estimated_remaining_views', 96);

        $ageGroups = collect($res->json('data.demographics.age_groups'))->keyBy('bracket');
        $this->assertEquals(1, $ageGroups['18-24']['verified']);
        $this->assertEquals(100.0, $ageGroups['18-24']['pass_rate']);
        $this->assertEquals(1, $ageGroups['35-44']['failed']);
        $this->assertEquals(0.0, $ageGroups['35-44']['pass_rate']);

        $genders = collect($res->json('data.demographics.genders'))->keyBy('gender');
        $this->assertEquals(2, $genders['Female']['views']);
        $this->assertEquals(1, $genders['Female']['verified']);
        $this->assertEquals(1, $genders['Female']['failed']);
        $this->assertEquals(50.0, $genders['Male']['pass_rate']);

        $this->assertCount(10, $res->json('data.time_series'));
        $this->assertCount(4, $res->json('data.recent_sessions'));
        $this->assertCount(4, $res->json('data.demographics.city_breakdown'));
    }

    public function test_campaign_analytics_caps_recent_sessions_while_aggregating_all_views(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Bounded Session Feed Campaign',
            'video_url' => 'https://example.com/bounded.mp4',
            'budget' => 5000,
            'remaining_budget' => 4775,
            'reward_per_view' => 5.0,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
        ]);

        for ($i = 0; $i < 45; $i++) {
            AdInteraction::create([
                'user_id' => $this->viewer->id,
                'campaign_id' => $campaign->id,
                'watched_seconds' => 30.0,
                'completed' => true,
                'quiz_passed' => true,
            ]);
        }

        Sanctum::actingAs($this->advertiserA);

        $res = $this->getJson("/api/analytics/campaign/{$campaign->id}?days=30");
        $res->assertStatus(200)
            ->assertJsonPath('data.total_views', 45)
            ->assertJsonPath('data.completed_views', 45)
            ->assertJsonPath('data.quiz_passed_count', 45)
            ->assertJsonPath('data.outcomes.verified_passed', 45);

        $this->assertCount(40, $res->json('data.recent_sessions'));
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

        Sanctum::actingAs($this->advertiserA);
        $this->getJson('/api/campaigns/manage')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $campA->id);

        Sanctum::actingAs($this->advertiserB);
        $this->patchJson("/api/campaigns/{$campA->id}/status", ['status' => 'paused'])
            ->assertStatus(403);

        Sanctum::actingAs($this->admin);
        $this->getJson('/api/campaigns/manage')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.current_page', 1);

        $this->getJson('/api/campaigns/manage?per_page=1&page=2')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('data.0.id', $campA->id);

        $this->patchJson("/api/campaigns/{$campA->id}/status", ['status' => 'paused'])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'paused');

        $this->patchJson("/api/campaigns/{$campB->id}/status", ['status' => 'active'])
            ->assertStatus(422);
    }

    public function test_profile_update_supports_actor_name_company_and_scheduled_campaign(): void
    {
        Sanctum::actingAs($this->advertiserA);

        $this->putJson('/api/auth/demographics', [
            'name' => 'Alpha Updated',
            'company_name' => 'Alpha Roasters PLC',
            'city' => 'Hawassa',
        ])->assertStatus(200)
            ->assertJsonPath('data.name', 'Alpha Updated')
            ->assertJsonPath('data.company_name', 'Alpha Roasters PLC')
            ->assertJsonPath('data.city', 'Hawassa');

        $start = now()->addHour()->toIso8601String();
        $end = now()->addDays(7)->toIso8601String();

        $this->postJson('/api/campaigns', [
            'title' => 'Scheduled Campaign',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 250,
            'reward_per_view' => 2.5,
            'started_at' => $start,
            'completed_at' => $end,
        ])->assertStatus(201)
            ->assertJsonPath('data.title', 'Scheduled Campaign');

        $this->assertDatabaseHas('campaigns', [
            'title' => 'Scheduled Campaign',
            'advertiser_id' => $this->advertiserA->id,
        ]);
    }

    public function test_leads_csv_export_neutralizes_spreadsheet_formula_injection(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => '=SUM(1+1) Campaign',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 500,
            'remaining_budget' => 500,
            'reward_per_view' => 5.0,
            'status' => CampaignStatus::ACTIVE,
        ]);

        SurveyResponse::create([
            'campaign_id' => $campaign->id,
            'user_id' => $this->viewer->id,
            'question' => '@HYPERLINK("https://evil.test")',
            'selected_answer' => '=cmd|/C calc!A0',
            'opted_in' => true,
        ]);

        $nonOptedViewer = User::forceCreate([
            'name' => 'Non Opted Viewer',
            'phone' => '+251911887766',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        SurveyResponse::create([
            'campaign_id' => $campaign->id,
            'user_id' => $nonOptedViewer->id,
            'question' => 'Should omit private viewer',
            'selected_answer' => 'Never',
            'opted_in' => false,
        ]);

        Sanctum::actingAs($this->advertiserA);

        $response = $this->get("/api/analytics/campaign/{$campaign->id}/leads/csv");
        $response->assertOk();

        $csv = $response->streamedContent();
        $this->assertStringContainsString("'=SUM(1+1) Campaign", $csv);
        $this->assertStringContainsString("'@HYPERLINK(\"\"https://evil.test\"\")", $csv);
        $this->assertStringContainsString("'=cmd|/C calc!A0", $csv);
        $this->assertStringNotContainsString('911887766', $csv);
    }

    public function test_campaign_feed_returns_bounded_pagination_metadata(): void
    {
        for ($i = 1; $i <= 3; $i++) {
            Campaign::create([
                'advertiser_id' => $this->advertiserA->id,
                'title' => "Feed Campaign {$i}",
                'video_url' => "https://example.com/feed{$i}.mp4",
                'budget' => 500,
                'remaining_budget' => 500,
                'reward_per_view' => 2.0 + $i,
                'status' => CampaignStatus::ACTIVE,
            ]);
        }

        Sanctum::actingAs($this->viewer);

        $this->getJson('/api/campaigns/feed?per_page=2&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 2);
    }

    public function test_analytics_snapshot_command_populates_analytics_reports_and_exposes_history(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Snapshot Ad',
            'video_url' => 'https://example.com/snapshot.mp4',
            'budget' => 1000,
            'remaining_budget' => 900,
            'reward_per_view' => 5.0,
            'status' => CampaignStatus::ACTIVE,
        ]);

        AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => true,
        ]);

        $this->artisan('analytics:snapshot --days=30')->assertExitCode(0);

        $this->assertDatabaseHas('analytics_reports', [
            'campaign_id' => null,
            'total_views' => 1,
            'quiz_passed_count' => 1,
        ]);
        $this->assertDatabaseHas('analytics_reports', [
            'campaign_id' => $campaign->id,
            'total_views' => 1,
            'quiz_passed_count' => 1,
        ]);

        Sanctum::actingAs($this->admin);
        $this->getJson('/api/analytics/admin/snapshots?scope=campaigns')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.campaign_id', $campaign->id);
    }

    public function test_platform_financials_exclude_refunded_escrow_and_empty_targeting_remains_eligible(): void
    {
        // Funded closed campaign with 200 consumed + 800 refunded, plus unfunded DRAFT (1000)
        Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Closed With Refund',
            'video_url' => 'https://example.com/closed.mp4',
            'budget' => 1000.00,
            'remaining_budget' => 0.00,
            'refunded_amount' => 800.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::COMPLETED,
            'closed_at' => now(),
        ]);

        Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Unfunded Draft',
            'video_url' => 'https://example.com/draft.mp4',
            'budget' => 1000.00,
            'remaining_budget' => 0.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::DRAFT,
        ]);

        $emptyTargetActive = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Empty Arrays Unrestricted',
            'video_url' => 'https://example.com/open.mp4',
            'budget' => 500.00,
            'remaining_budget' => 500.00,
            'reward_per_view' => 5.00,
            'target_cities' => [],
            'target_genders' => [],
            'status' => CampaignStatus::ACTIVE,
        ]);

        Sanctum::actingAs($this->admin);
        $this->getJson('/api/analytics/admin/overview?days=7')
            ->assertOk()
            ->assertJsonPath('data.financials.total_refunded_escrow', 800)
            ->assertJsonPath('data.financials.consumed_ad_spend', 200)
            ->assertJsonPath('data.financials.gross_profit', 200);

        // Creating with empty targeting arrays normalizes to null AND DB empty arrays stay visible in viewer feed
        Sanctum::actingAs($this->advertiserA);
        $created = $this->postJson('/api/campaigns', [
            'title' => 'Empty Array Input Campaign',
            'video_url' => 'https://example.com/array.mp4',
            'budget' => 100,
            'reward_per_view' => 2.0,
            'target_cities' => [],
            'target_genders' => [],
        ])->assertCreated();

        $createdModel = Campaign::findOrFail((int) $created->json('data.id'));
        $this->assertNull($createdModel->target_cities);
        $this->assertNull($createdModel->target_genders);

        Sanctum::actingAs($this->viewer);
        $feedIds = collect($this->getJson('/api/campaigns/feed')->assertOk()->json('data'))->pluck('id')->all();
        $this->assertContains($emptyTargetActive->id, $feedIds);
    }

    public function test_blocked_skips_counts_only_violation_flags_and_payout_series_uses_processed_at(): void
    {
        $campaign = Campaign::create([
            'advertiser_id' => $this->advertiserA->id,
            'title' => 'Violation Telemetry Check',
            'video_url' => 'https://example.com/telemetry-check.mp4',
            'budget' => 500.00,
            'remaining_budget' => 495.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::ACTIVE,
        ]);

        // Normal started session with baseline flags only (NOT a violation)
        AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 15.0,
            'completed' => true,
            'quiz_passed' => true,
            'telemetry_flags' => [
                'budget_reserved' => true,
                'assigned_question_id' => 1,
            ],
        ]);

        // Actual skip/seek violation session
        $otherViewer = User::forceCreate([
            'name' => 'Second Telemetry Viewer',
            'phone' => '+251922000099',
            'password' => bcrypt('secret123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        AdInteraction::create([
            'user_id' => $otherViewer->id,
            'campaign_id' => $campaign->id,
            'watched_seconds' => 2.0,
            'completed' => false,
            'quiz_passed' => false,
            'telemetry_flags' => [
                'budget_reserved' => true,
                'seek_violation' => true,
            ],
        ]);

        // Completed payout requested 40 days ago but processed today must appear in 7-day disbursed_etb
        $payout = WithdrawalRequest::create([
            'reference' => 'WD-SERIES-PROCESSED-01',
            'user_id' => $this->viewer->id,
            'amount' => 150.00,
            'method' => 'telebirr',
            'account_number' => '+251911223344',
            'status' => WithdrawalStatus::COMPLETED,
            'processed_at' => now(),
        ]);
        DB::table('withdrawal_requests')
            ->where('id', $payout->id)
            ->update(['created_at' => now()->subDays(40)]);

        Sanctum::actingAs($this->admin);
        $res = $this->getJson('/api/analytics/admin/overview?days=7')->assertOk();

        $res->assertJsonPath('data.telemetry.blocked_skips', 1);

        $timeSeries = collect($res->json('data.time_series'));
        $this->assertSame(1, (int) $timeSeries->sum('blocked_skips'));
        $this->assertEqualsWithDelta(150.0, (float) $timeSeries->sum('disbursed_etb'), 0.01);
    }
}
