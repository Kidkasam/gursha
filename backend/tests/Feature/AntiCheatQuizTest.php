<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\AntiCheatQuiz\Actions\VerifyAndRewardSessionAction;
use App\Modules\AntiCheatQuiz\Events\AdVerifiedSuccessfully;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\LedgerWallet\Actions\CalculateAvailableBalanceAction;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AntiCheatQuizTest extends TestCase
{
    use RefreshDatabase;

    private User $viewer;

    private User $advertiser;

    private Campaign $campaign;

    private Question $question;

    protected function setUp(): void
    {
        parent::setUp();

        $this->advertiser = User::forceCreate([
            'name' => 'Ad Agency PLC',
            'phone' => '+251911000001',
            'password' => bcrypt('password123'),
            'role' => UserRole::ADVERTISER,
            'phone_verified_at' => now(),
        ]);

        $this->viewer = User::forceCreate([
            'name' => 'Chala Tadesse',
            'phone' => '+251922000002',
            'password' => bcrypt('password123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
        ]);

        $this->campaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Ethio Telecom 5G Promo',
            'video_url' => 'https://example.com/video.mp4',
            'budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
            'started_at' => now(),
        ]);

        $this->question = Question::create([
            'campaign_id' => $this->campaign->id,
            'question_text' => 'What speed network was announced?',
            'options' => ['3G', '4G', '5G', 'Dial-Up'],
            'correct_option' => '5G',
        ]);
    }

    /**
     * @return array<string, string>
     */
    private function deviceHeaders(): array
    {
        return ['X-Device-Fingerprint' => 'fp_anticheat_viewer_01'];
    }

    public function test_it_locks_concurrent_playback_sessions(): void
    {
        Sanctum::actingAs($this->viewer);

        // 1. Start first session -> succeeds with 201 Created
        $res1 = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ]);
        $res1->assertCreated()
            ->assertJsonStructure(['data' => ['id', 'video_url', 'question']]);

        // 2. Start immediate second session while first is within 120s cooldown -> HTTP 409 Conflict
        $res2 = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ]);
        $res2->assertStatus(409);
    }

    public function test_it_penalizes_seeking_and_excessive_blurs_via_telemetry(): void
    {
        Sanctum::actingAs($this->viewer);

        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ]);
        $sessionId = (int) $startRes->json('data.id');

        // Submit telemetry reporting scrubbing and 4 tab blurs
        $telemetryRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/telemetry', [
            'session_id' => $sessionId,
            'duration' => 30.0,
            'watched_duration' => 20.0,
            'blur_count' => 4,
            'seek_count' => 2,
        ]);
        $telemetryRes->assertOk();

        // Check AdInteraction flags
        $interaction = AdInteraction::findOrFail($sessionId);
        $this->assertTrue($interaction->telemetry_flags['seek_violation'] ?? false);
        $this->assertTrue($interaction->telemetry_flags['excessive_blur'] ?? false);

        // Time passes, user answers correctly, but telemetry flags must block reward
        DB::table('ad_interactions')->where('id', $sessionId)->update([
            'created_at' => now()->subSeconds(35),
        ]);

        $verifyRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ]);

        $verifyRes->assertStatus(422);
        $this->assertFalse((bool) $verifyRes->json('rewarded'));
    }

    public function test_it_rejects_unassigned_or_mismatched_question_ids(): void
    {
        Sanctum::actingAs($this->viewer);

        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ]);
        $sessionId = (int) $startRes->json('data.id');

        // Create an unrelated question from another campaign
        $otherQuestion = Question::create([
            'campaign_id' => null,
            'question_text' => 'Unrelated question',
            'options' => ['A', 'B'],
            'correct_option' => 'A',
        ]);

        // Submit verification with unrelated question ID
        $verifyRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $otherQuestion->id,
            'selected_option' => 'A',
        ]);

        $verifyRes->assertStatus(422)
            ->assertJson([
                'message' => 'Invalid question submitted for this verification session.',
                'quiz_passed' => false,
                'rewarded' => false,
            ]);
    }

    public function test_it_rejects_premature_verification_as_speed_hack(): void
    {
        Sanctum::actingAs($this->viewer);

        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ]);
        $sessionId = (int) $startRes->json('data.id');

        // Immediately try to verify (0 seconds elapsed for a 30s video)
        $verifyRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ]);

        $verifyRes->assertStatus(422);
        $this->assertFalse((bool) $verifyRes->json('rewarded'));

        $interaction = AdInteraction::findOrFail($sessionId);
        $this->assertTrue($interaction->telemetry_flags['speed_hack_detected'] ?? false);
    }

    public function test_it_verifies_and_rewards_valid_attentive_viewer(): void
    {
        Sanctum::actingAs($this->viewer);

        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ]);
        $sessionId = (int) $startRes->json('data.id');

        // Simulate complete attentive viewing duration elapsed (35 seconds > 30s) and telemetry heartbeat
        $this->travel(35)->seconds();

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/telemetry', [
            'session_id' => $sessionId,
            'duration' => 30.0,
            'watched_duration' => 30.0,
            'blur_count' => 0,
            'seek_count' => 0,
        ])->assertOk();

        $verifyRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ]);

        $verifyRes->assertOk()
            ->assertJson([
                'message' => 'Ad verified and rewarded successfully!',
                'quiz_passed' => true,
                'rewarded' => true,
            ]);

        // Assert session completed
        $interaction = AdInteraction::findOrFail($sessionId);
        $this->assertTrue((bool) $interaction->completed);
        $this->assertTrue((bool) $interaction->quiz_passed);

        // Assert campaign remaining budget was reserved at start (100 - 2.50 = 97.50)
        $this->campaign->refresh();
        $this->assertEquals(97.50, $this->campaign->remaining_budget);

        // Assert viewer wallet ledger credited with 2.50 ETB
        $this->assertDatabaseHas('wallet_ledgers', [
            'user_id' => $this->viewer->id,
            'amount' => 2.50,
            'balance_after' => 2.50,
        ]);
    }

    public function test_viewer_cannot_repeat_already_rewarded_campaign_and_feed_hides_it(): void
    {
        Sanctum::actingAs($this->viewer);

        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ])->assertCreated();

        $sessionId = (int) $startRes->json('data.id');
        $this->travel(35)->seconds();

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/telemetry', [
            'session_id' => $sessionId,
            'duration' => 30.0,
            'watched_duration' => 30.0,
            'blur_count' => 0,
            'seek_count' => 0,
        ])->assertOk();

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ])->assertOk();

        // Feed must now hide the completed campaign for this viewer
        $feedRes = $this->getJson('/api/campaigns/feed')->assertOk();
        $this->assertNotContains($this->campaign->id, array_column($feedRes->json('data'), 'id'));

        // Re-starting the same already-rewarded campaign must return 409 Conflict
        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ])->assertStatus(409)
            ->assertJsonPath('message', fn ($msg) => str_contains($msg, 'already earned the reward'));
    }

    public function test_atomic_daily_ad_cap_blocks_excess_sessions_even_with_cold_cache(): void
    {
        config(['services.ads.daily_cap' => 1]);
        Sanctum::actingAs($this->viewer);

        $campaignTwo = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Second Brand Ad',
            'video_url' => 'https://example.com/video2.mp4',
            'budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
            'started_at' => now(),
        ]);

        // Complete first ad up to cap = 1
        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ])->assertCreated();

        $sessionId = (int) $startRes->json('data.id');
        $this->travel(35)->seconds();

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/telemetry', [
            'session_id' => $sessionId,
            'duration' => 30.0,
            'watched_duration' => 30.0,
            'blur_count' => 0,
            'seek_count' => 0,
        ])->assertOk();

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ])->assertOk();

        // Flush cache so EnforceDailyAdCap falls back cleanly and DB check inside transaction still blocks
        Cache::flush();

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $campaignTwo->id,
        ])->assertStatus(429);
    }

    public function test_it_rejects_verification_without_telemetry_watch_progress(): void
    {
        Sanctum::actingAs($this->viewer);

        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ])->assertCreated();

        $sessionId = (int) $startRes->json('data.id');

        // Elapsed time passes without submitting playback telemetry
        $this->travel(35)->seconds();

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ])->assertStatus(422);

        $interaction = AdInteraction::findOrFail($sessionId);
        $this->assertTrue($interaction->telemetry_flags['insufficient_watch_telemetry'] ?? false);
        $this->campaign->refresh();
        $this->assertEquals(100.00, (float) $this->campaign->remaining_budget);
    }

    public function test_survey_validates_session_campaign_match_and_prevents_duplicates(): void
    {
        $otherCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Other Ad',
            'video_url' => 'https://example.com/other.mp4',
            'budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 30,
            'status' => CampaignStatus::ACTIVE,
            'started_at' => now(),
        ]);

        Sanctum::actingAs($this->viewer);
        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ])->assertCreated();
        $sessionId = (int) $startRes->json('data.id');

        // Wrong campaign_id for this session rejected
        $this->postJson('/api/sessions/survey', [
            'session_id' => $sessionId,
            'campaign_id' => $otherCampaign->id,
            'question' => 'Would you buy?',
            'selected_answer' => 'Yes',
        ])->assertStatus(422);

        // Complete watch telemetry and pass quiz before submitting feedback survey
        $this->travel(35)->seconds();
        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/telemetry', [
            'session_id' => $sessionId,
            'duration' => 30.0,
            'watched_duration' => 30.0,
            'blur_count' => 0,
            'seek_count' => 0,
        ])->assertOk();

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ])->assertOk();

        // Matching campaign succeeds once, then second submission returns 409
        $this->postJson('/api/sessions/survey', [
            'session_id' => $sessionId,
            'campaign_id' => $this->campaign->id,
            'question' => 'Would you buy?',
            'selected_answer' => 'Yes',
        ])->assertCreated();

        $this->postJson('/api/sessions/survey', [
            'session_id' => $sessionId,
            'campaign_id' => $this->campaign->id,
            'question' => 'Would you buy?',
            'selected_answer' => 'No',
        ])->assertStatus(409);
    }

    public function test_campaign_creation_rejects_mismatched_custom_quiz_correct_option(): void
    {
        Sanctum::actingAs($this->advertiser);

        $this->postJson('/api/campaigns', [
            'title' => 'Invalid Quiz Campaign',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 500,
            'reward_per_view' => 2.5,
            'quiz_question' => 'What color is the cup?',
            'quiz_options' => ['Red', 'Blue'],
            'quiz_correct_option' => 'Green',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['quiz_correct_option']);
    }

    public function test_cheat_rejected_quiz_verify_closes_session_without_persisting_quiz_passed_or_allowing_replay(): void
    {
        Sanctum::actingAs($this->viewer);

        $startRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ])->assertCreated();

        $sessionId = (int) $startRes->json('data.id');

        // Immediate verify triggers speed_hack_detected
        $firstVerify = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ])->assertStatus(422);

        $this->assertFalse((bool) $firstVerify->json('quiz_passed'));
        $this->assertFalse((bool) $firstVerify->json('rewarded'));

        $interaction = AdInteraction::findOrFail($sessionId);
        $this->assertFalse((bool) $interaction->quiz_passed);
        $this->assertTrue((bool) $interaction->completed);
        $this->assertTrue($interaction->telemetry_flags['speed_hack_detected'] ?? false);

        $this->campaign->refresh();
        $this->assertEquals(100.00, (float) $this->campaign->remaining_budget);

        // Even after waiting past watch window and re-submitting telemetry/quiz verify, replay is permanently blocked
        $this->travel(35)->seconds();

        $replayRes = $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $sessionId,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ])->assertStatus(422);

        $this->assertFalse((bool) $replayRes->json('quiz_passed'));
        $this->assertFalse((bool) $replayRes->json('rewarded'));
        $this->assertEquals(0.0, app(CalculateAvailableBalanceAction::class)->execute($this->viewer->id)->availableBalance->amount);
    }

    public function test_survey_opt_in_defaults_false_and_persists_explicit_opt_in(): void
    {
        Sanctum::actingAs($this->viewer);

        $firstSession = (int) $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ])->assertCreated()->json('data.id');

        $this->travel(35)->seconds();
        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/telemetry', [
            'session_id' => $firstSession,
            'duration' => 30.0,
            'watched_duration' => 30.0,
            'blur_count' => 0,
            'seek_count' => 0,
        ])->assertOk();
        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $firstSession,
            'question_id' => $this->question->id,
            'selected_option' => '5G',
        ])->assertOk();

        $this->postJson('/api/sessions/survey', [
            'session_id' => $firstSession,
            'campaign_id' => $this->campaign->id,
            'question' => 'Likelihood to recommend?',
            'selected_answer' => 'Likely',
        ])->assertCreated()
            ->assertJsonPath('data.opted_in', false);

        $secondCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Second OptIn Ad',
            'video_url' => 'https://example.com/optin2.mp4',
            'budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 2.50,
            'duration_seconds' => 15,
            'status' => CampaignStatus::ACTIVE,
            'started_at' => now(),
        ]);

        $secondQuestion = Question::create([
            'campaign_id' => $secondCampaign->id,
            'question_text' => 'What product was showcased?',
            'options' => ['Coffee', 'Tea'],
            'correct_option' => 'Coffee',
        ]);

        $secondSession = (int) $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $secondCampaign->id,
        ])->assertCreated()->json('data.id');

        $this->travel(20)->seconds();
        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/telemetry', [
            'session_id' => $secondSession,
            'duration' => 15.0,
            'watched_duration' => 15.0,
            'blur_count' => 0,
            'seek_count' => 0,
        ])->assertOk();
        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/verify', [
            'session_id' => $secondSession,
            'question_id' => $secondQuestion->id,
            'selected_option' => 'Coffee',
        ])->assertOk();

        $this->postJson('/api/sessions/survey', [
            'session_id' => $secondSession,
            'campaign_id' => $secondCampaign->id,
            'question' => 'Likelihood to recommend?',
            'selected_answer' => 'Very Likely',
            'opted_in' => true,
        ])->assertCreated()
            ->assertJsonPath('data.opted_in', true);
    }

    public function test_verify_reward_requires_wallet_contract_and_defers_cache_and_event_until_commit(): void
    {
        $ctor = new \ReflectionMethod(VerifyAndRewardSessionAction::class, '__construct');
        $walletParam = $ctor->getParameters()[1] ?? null;
        $this->assertNotNull($walletParam);
        $this->assertFalse($walletParam->allowsNull());

        Event::fake([AdVerifiedSuccessfully::class]);

        Sanctum::actingAs($this->viewer);
        $sessionId = (int) $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $this->campaign->id,
        ])->assertCreated()->json('data.id');

        $this->travel(35)->seconds();

        AdInteraction::where('id', $sessionId)->update([
            'watched_seconds' => 30.0,
            'quiz_passed' => true,
        ]);

        $cacheKey = 'user:' . $this->viewer->id . ':completed_ads:' . today()->toDateString();
        Cache::forget($cacheKey);

        DB::beginTransaction();
        try {
            $verified = app(VerifyAndRewardSessionAction::class)->execute($sessionId);
            $this->assertTrue($verified);

            // Before outer transaction commits, daily cap cache & event must NOT have fired prematurely
            $this->assertFalse(Cache::has($cacheKey));
            Event::assertNotDispatched(AdVerifiedSuccessfully::class);
        } finally {
            DB::rollBack();
        }

        $this->assertFalse(Cache::has($cacheKey));
        Event::assertNotDispatched(AdVerifiedSuccessfully::class);
    }

    public function test_survey_responses_table_has_opted_in_column_and_valid_migration_reference(): void
    {
        $this->assertTrue(Schema::hasColumns('survey_responses', [
            'id',
            'user_id',
            'campaign_id',
            'question',
            'selected_answer',
            'opted_in',
        ]));

        $migrationContent = (string) file_get_contents(
            app_path('Modules/AntiCheatQuiz/Database/Migrations/2026_12_22_000005_add_opted_in_to_survey_responses_table.php')
        );
        $this->assertStringNotContainsString('sentiment_choice', $migrationContent);
        $this->assertStringContainsString("->after('selected_answer')", $migrationContent);
    }

    public function test_survey_rejects_incomplete_or_failed_sessions_and_duplicate_submissions(): void
    {
        Sanctum::actingAs($this->viewer);

        $incomplete = AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $this->campaign->id,
            'watched_seconds' => 5.0,
            'completed' => false,
            'quiz_passed' => false,
            'telemetry_flags' => ['budget_reserved' => true],
        ]);

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/survey', [
            'session_id' => $incomplete->id,
            'campaign_id' => $this->campaign->id,
            'question' => 'Recommend?',
            'selected_answer' => 'Yes',
        ])->assertStatus(422);

        $failedQuiz = AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $this->campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => false,
            'telemetry_flags' => ['budget_reserved' => true],
        ]);

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/survey', [
            'session_id' => $failedQuiz->id,
            'campaign_id' => $this->campaign->id,
            'question' => 'Recommend?',
            'selected_answer' => 'Yes',
        ])->assertStatus(422);

        $passed = AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $this->campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => true,
            'telemetry_flags' => ['budget_reserved' => true],
        ]);

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/survey', [
            'session_id' => $passed->id,
            'campaign_id' => $this->campaign->id,
            'question' => 'Recommend?',
            'selected_answer' => 'Yes',
        ])->assertStatus(201);

        $this->assertDatabaseHas('survey_responses', [
            'user_id' => $this->viewer->id,
            'campaign_id' => $this->campaign->id,
            'opted_in' => false,
        ]);

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/survey', [
            'session_id' => $passed->id,
            'campaign_id' => $this->campaign->id,
            'question' => 'Recommend?',
            'selected_answer' => 'No',
        ])->assertStatus(409);
    }

    public function test_telemetry_is_rejected_without_mutation_after_session_completion(): void
    {
        Sanctum::actingAs($this->viewer);

        $completedSession = AdInteraction::create([
            'user_id' => $this->viewer->id,
            'campaign_id' => $this->campaign->id,
            'watched_seconds' => 30.0,
            'completed' => true,
            'quiz_passed' => true,
            'telemetry_flags' => ['budget_reserved' => true],
        ]);

        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/telemetry', [
            'session_id' => $completedSession->id,
            'duration' => 30.0,
            'watched_duration' => 2.0,
            'blur_count' => 0,
            'seek_count' => 4,
        ])->assertStatus(409);

        $completedSession->refresh();
        $this->assertSame(30.0, (float) $completedSession->watched_seconds);
        $this->assertSame(['budget_reserved' => true], $completedSession->telemetry_flags);
    }

    public function test_require_campaign_question_blocks_quizless_campaigns_and_fallback_generation(): void
    {
        config(['services.ads.require_campaign_question' => true]);

        Sanctum::actingAs($this->advertiser);
        $this->postJson('/api/campaigns', [
            'title' => 'Quizless Prod Campaign',
            'video_url' => 'https://example.com/ad.mp4',
            'budget' => 500,
            'reward_per_view' => 2.5,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['quiz_question']);

        $quizlessCampaign = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Missing Question Active Ad',
            'video_url' => 'https://example.com/no-quiz.mp4',
            'budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 2.50,
            'status' => CampaignStatus::ACTIVE,
        ]);

        Sanctum::actingAs($this->viewer);
        $this->withHeaders($this->deviceHeaders())->postJson('/api/sessions/start', [
            'campaign_id' => $quizlessCampaign->id,
        ])->assertStatus(422);

        $this->assertSame(0, Question::where('campaign_id', $quizlessCampaign->id)->count());
    }

    public function test_schedule_and_targeting_eligibility_enforced_at_session_start_and_video_token(): void
    {
        $targetedViewer = User::forceCreate([
            'name' => 'Hawassa Female 25',
            'phone' => '+251911887766',
            'password' => bcrypt('password123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
            'city' => 'Hawassa',
            'gender' => 'female',
            'birth_date' => now()->subYears(25)->toDateString(),
        ]);

        $ineligibleViewer = User::forceCreate([
            'name' => 'Adama Male 45',
            'phone' => '+251911887755',
            'password' => bcrypt('password123'),
            'role' => UserRole::VIEWER,
            'phone_verified_at' => now(),
            'city' => 'Adama',
            'gender' => 'male',
            'birth_date' => now()->subYears(45)->toDateString(),
        ]);

        $future = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Future Scheduled Ad',
            'video_url' => 'https://example.com/future.mp4',
            'budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::ACTIVE,
            'started_at' => now()->addDay(),
        ]);

        $expired = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Expired Scheduled Ad',
            'video_url' => 'https://example.com/expired.mp4',
            'budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::ACTIVE,
            'completed_at' => now()->subMinute(),
        ]);

        $targeted = Campaign::create([
            'advertiser_id' => $this->advertiser->id,
            'title' => 'Hawassa Targeted Ad',
            'video_url' => 'https://example.com/targeted.mp4',
            'budget' => 100.00,
            'remaining_budget' => 100.00,
            'reward_per_view' => 5.00,
            'status' => CampaignStatus::ACTIVE,
            'target_cities' => ['Hawassa'],
            'target_genders' => ['female'],
            'min_age' => 20,
            'max_age' => 30,
        ]);

        Question::create([
            'campaign_id' => $targeted->id,
            'question_text' => 'Which city?',
            'options' => ['Hawassa', 'Jimma'],
            'correct_option' => 'Hawassa',
        ]);

        // Future and expired campaigns fail closed for viewers with zero budget reserved
        Sanctum::actingAs($targetedViewer);
        $this->withHeaders(['X-Device-Fingerprint' => 'fp_elig_viewer_001'])
            ->postJson('/api/sessions/start', ['campaign_id' => $future->id])
            ->assertStatus(422);
        $this->postJson("/api/campaigns/{$future->id}/token")->assertStatus(403);
        $this->assertEquals(100.00, (float) $future->fresh()->remaining_budget);

        $this->withHeaders(['X-Device-Fingerprint' => 'fp_elig_viewer_001'])
            ->postJson('/api/sessions/start', ['campaign_id' => $expired->id])
            ->assertStatus(422);
        $this->postJson("/api/campaigns/{$expired->id}/token")->assertStatus(403);
        $this->assertEquals(100.00, (float) $expired->fresh()->remaining_budget);

        // City / gender / age mismatches rejected for ineligible viewers
        foreach ([
            ['target_cities' => ['Hawassa'], 'target_genders' => null, 'min_age' => null, 'max_age' => null],
            ['target_cities' => null, 'target_genders' => ['female'], 'min_age' => null, 'max_age' => null],
            ['target_cities' => null, 'target_genders' => null, 'min_age' => 20, 'max_age' => 30],
        ] as $attrs) {
            $targeted->update($attrs);
            Sanctum::actingAs($ineligibleViewer);
            $this->withHeaders(['X-Device-Fingerprint' => 'fp_inelig_viewer_002'])
                ->postJson('/api/sessions/start', ['campaign_id' => $targeted->id])
                ->assertStatus(403);
            $this->postJson("/api/campaigns/{$targeted->id}/token")->assertStatus(403);
            $this->assertEquals(100.00, (float) $targeted->fresh()->remaining_budget);
        }

        // Restore full targeting: owning advertiser can still preview token, and matching viewer succeeds cleanly
        $targeted->update([
            'target_cities' => ['Hawassa'],
            'target_genders' => ['female'],
            'min_age' => 20,
            'max_age' => 30,
        ]);

        Sanctum::actingAs($this->advertiser);
        $this->postJson("/api/campaigns/{$targeted->id}/token")->assertOk();

        Sanctum::actingAs($targetedViewer);
        $this->postJson("/api/campaigns/{$targeted->id}/token")->assertOk();
        $this->withHeaders(['X-Device-Fingerprint' => 'fp_elig_viewer_001'])
            ->postJson('/api/sessions/start', ['campaign_id' => $targeted->id])
            ->assertCreated();
        $this->assertEquals(95.00, (float) $targeted->fresh()->remaining_budget);
    }
}
