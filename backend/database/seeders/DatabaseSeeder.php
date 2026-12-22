<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Enums\UserRole;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Create Test Viewer
        $viewer = User::updateOrCreate(
            ['phone' => '0911223344'],
            [
                'name' => 'Abebe Bikila',
                'email' => 'viewer@gursha.et',
                'password' => Hash::make('password123'),
                'phone_verified_at' => now(),
                'role' => UserRole::VIEWER,
                'gender' => 'male',
                'birth_date' => '1995-05-15',
                'city' => 'Addis Ababa',
            ]
        );

        // 2. Create Test Advertiser (pre-verified brand partner)
        $advertiser = User::updateOrCreate(
            ['phone' => '0922334455'],
            [
                'name' => 'Ethio Telecom Marketing',
                'email' => 'advertiser@gursha.et',
                'password' => Hash::make('password123'),
                'phone_verified_at' => now(),
                'role' => UserRole::ADVERTISER,
                'company_name' => 'Ethio Telecom',
                'tin_number' => '0041289451',
                'kyb_status' => 'verified',
                'kyb_submitted_at' => now()->subDays(7),
                'advertiser_verified_at' => now()->subDays(6),
                'city' => 'Addis Ababa',
            ]
        );

        // 3. Create Test Admin
        User::updateOrCreate(
            ['phone' => '0933445566'],
            [
                'name' => 'System Administrator',
                'email' => 'admin@gursha.et',
                'password' => Hash::make('password123'),
                'phone_verified_at' => now(),
                'role' => UserRole::ADMIN,
                'city' => 'Addis Ababa',
            ]
        );

        // 4. Campaign 1: Telebirr SuperApp
        $telebirrCampaign = Campaign::updateOrCreate(
            ['title' => 'Send Money Instantly with Telebirr'],
            [
                'advertiser_id' => $advertiser->id,
                'video_url' => 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
                'duration_seconds' => 15,
                'budget' => 5000.00,
                'remaining_budget' => 4950.00,
                'reward_per_view' => 5.00,
                'status' => CampaignStatus::ACTIVE,
                'started_at' => now()->subDays(1),
                'completed_at' => now()->addDays(30),
            ]
        );

        Question::updateOrCreate(
            [
                'campaign_id' => $telebirrCampaign->id,
                'question_text' => 'What is the fastest way to send money across Ethiopia using your smartphone?',
            ],
            [
                'options' => ['Telebirr SuperApp', 'Bank Paper Cheque', 'Postal Mail', 'In-Person Cash Deposit'],
                'correct_option' => 'Telebirr SuperApp',
            ]
        );

        Question::updateOrCreate(
            [
                'campaign_id' => $telebirrCampaign->id,
                'question_text' => 'Which financial service was highlighted in the demonstration?',
            ],
            [
                'options' => ['Instant Digital Transfer', 'Stock Market IPO', 'Foreign Currency Bond', 'Physical Gold Trading'],
                'correct_option' => 'Instant Digital Transfer',
            ]
        );

        // 5. Campaign 2: Ethiopian Airlines
        $airlineCampaign = Campaign::updateOrCreate(
            ['title' => 'Ethiopian Airlines: Connect Africa to the World'],
            [
                'advertiser_id' => $advertiser->id,
                'video_url' => 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
                'duration_seconds' => 60,
                'budget' => 10000.00,
                'remaining_budget' => 9800.00,
                'reward_per_view' => 10.00,
                'status' => CampaignStatus::ACTIVE,
                'started_at' => now()->subDays(2),
                'completed_at' => now()->addDays(60),
            ]
        );

        Question::updateOrCreate(
            [
                'campaign_id' => $airlineCampaign->id,
                'question_text' => 'Which airline is recognized as the leading flag carrier of Africa?',
            ],
            [
                'options' => ['Ethiopian Airlines', 'Delta Air Lines', 'Lufthansa Cargo', 'Ryanair'],
                'correct_option' => 'Ethiopian Airlines',
            ]
        );

        Question::updateOrCreate(
            [
                'campaign_id' => $airlineCampaign->id,
                'question_text' => 'What modern aircraft was featured in the journey?',
            ],
            [
                'options' => ['Boeing 787 Dreamliner', 'Wright Flyer', 'Hot Air Balloon', 'Crop Duster Plane'],
                'correct_option' => 'Boeing 787 Dreamliner',
            ]
        );

        // 6. Campaign 3: Feres Ride Hailing
        $feresCampaign = Campaign::updateOrCreate(
            ['title' => 'Feres: Safe and Affordable Commute in Addis'],
            [
                'advertiser_id' => $advertiser->id,
                'video_url' => 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
                'duration_seconds' => 30,
                'budget' => 3000.00,
                'remaining_budget' => 2900.00,
                'reward_per_view' => 3.00,
                'status' => CampaignStatus::ACTIVE,
                'started_at' => now()->subHours(6),
                'completed_at' => now()->addDays(15),
            ]
        );

        Question::updateOrCreate(
            [
                'campaign_id' => $feresCampaign->id,
                'question_text' => 'What convenience does the ride-hailing app offer passengers in Addis Ababa?',
            ],
            [
                'options' => ['Quick pickup and transparent fare', 'Free international flights', 'Free hotel suites', 'Bicycle rental only'],
                'correct_option' => 'Quick pickup and transparent fare',
            ]
        );
    }
}
