<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use App\Modules\CampaignMedia\Models\Campaign;

class CompileAudienceDemographicsAction
{
    private const AGE_ORDER = ['18-24', '25-34', '35-44', '45+', 'Unspecified'];
    private const GENDER_ORDER = ['Male', 'Female', 'Unspecified'];

    /**
     * Compile full demographic breakdown (age bracket, gender, city), viewer watch outcomes
     * (succeeded vs failed/dropped/flagged), watch-depth retention, and campaign cost savings.
     *
     * @return array<string, mixed>
     */
    public function execute(Campaign $campaign): array
    {
        $duration = max(1, (int) ($campaign->duration_seconds ?? 30));
        $rewardPerView = (float) ($campaign->reward_per_view ?? 0.0);

        $interactions = AdInteraction::query()
            ->with('user:id,name,city,gender,birth_date')
            ->where('campaign_id', $campaign->id)
            ->orderByDesc('created_at')
            ->get();

        $surveysByUser = SurveyResponse::query()
            ->where('campaign_id', $campaign->id)
            ->orderByDesc('id')
            ->get()
            ->unique('user_id')
            ->keyBy('user_id');

        $totalViews = $interactions->count();

        $outcomes = [
            'verified_passed' => 0,
            'quiz_failed' => 0,
            'dropped_early' => 0,
            'flagged_anti_cheat' => 0,
        ];

        $retention = [
            '0-25%' => 0,
            '25-50%' => 0,
            '50-75%' => 0,
            '75-99%' => 0,
            '100%' => 0,
        ];

        $ageMap = [];
        foreach (self::AGE_ORDER as $bracket) {
            $ageMap[$bracket] = ['bracket' => $bracket, 'views' => 0, 'completed' => 0, 'verified' => 0, 'failed' => 0];
        }

        $genderMap = [];
        foreach (self::GENDER_ORDER as $g) {
            $genderMap[$g] = ['gender' => $g, 'views' => 0, 'completed' => 0, 'verified' => 0, 'failed' => 0];
        }

        $cityMap = [];
        $cityCountsLegacy = [];
        $watchedSum = 0.0;
        $sessions = [];

        foreach ($interactions as $idx => $item) {
            $user = $item->user;
            $flags = $item->telemetry_flags ?? [];
            $isFlagged = ! empty($flags['seek_violation']) || ! empty($flags['excessive_blur']);
            $isCompleted = (bool) $item->completed;
            $isVerified = $isCompleted && (bool) $item->quiz_passed;

            if ($isVerified) {
                $outcomeKey = 'verified_passed';
                $outcomes['verified_passed']++;
            } elseif ($isFlagged) {
                $outcomeKey = 'flagged_anti_cheat';
                $outcomes['flagged_anti_cheat']++;
            } elseif ($isCompleted) {
                $outcomeKey = 'quiz_failed';
                $outcomes['quiz_failed']++;
            } else {
                $outcomeKey = 'dropped_early';
                $outcomes['dropped_early']++;
            }

            // Watch depth retention bucket
            $watched = (float) ($item->watched_seconds ?? ($isCompleted ? $duration : 0.0));
            $watchedSum += $watched;
            $watchPct = $isCompleted
                ? 100
                : (int) min(99, max(0, round(($watched / $duration) * 100)));

            if ($isCompleted || $watchPct >= 100) {
                $retention['100%']++;
            } elseif ($watchPct >= 75) {
                $retention['75-99%']++;
            } elseif ($watchPct >= 50) {
                $retention['50-75%']++;
            } elseif ($watchPct >= 25) {
                $retention['25-50%']++;
            } else {
                $retention['0-25%']++;
            }

            // Age Bracket
            $bracket = $user?->age_bracket ?? 'Unspecified';
            if (! isset($ageMap[$bracket])) {
                $ageMap[$bracket] = ['bracket' => $bracket, 'views' => 0, 'completed' => 0, 'verified' => 0, 'failed' => 0];
            }
            $ageMap[$bracket]['views']++;
            if ($isCompleted) {
                $ageMap[$bracket]['completed']++;
            }
            if ($isVerified) {
                $ageMap[$bracket]['verified']++;
            } else {
                $ageMap[$bracket]['failed']++;
            }

            // Gender
            $rawGender = strtolower((string) ($user?->gender ?? ''));
            $genderLabel = match ($rawGender) {
                'male' => 'Male',
                'female' => 'Female',
                default => 'Unspecified',
            };
            $genderMap[$genderLabel]['views']++;
            if ($isCompleted) {
                $genderMap[$genderLabel]['completed']++;
            }
            if ($isVerified) {
                $genderMap[$genderLabel]['verified']++;
            } else {
                $genderMap[$genderLabel]['failed']++;
            }

            // City
            $cityLabel = $user?->city ?: 'Unspecified';
            if (! isset($cityMap[$cityLabel])) {
                $cityMap[$cityLabel] = ['city' => $cityLabel, 'views' => 0, 'completed' => 0, 'verified' => 0, 'failed' => 0];
            }
            $cityMap[$cityLabel]['views']++;
            if ($isCompleted) {
                $cityMap[$cityLabel]['completed']++;
            }
            if ($isVerified) {
                $cityMap[$cityLabel]['verified']++;
            } else {
                $cityMap[$cityLabel]['failed']++;
            }
            if ($user?->city) {
                $cityCountsLegacy[$user->city] = ($cityCountsLegacy[$user->city] ?? 0) + 1;
            }

            // Build recent playback session row (top 40)
            if ($idx < 40) {
                $firstName = $user?->name ? explode(' ', trim($user->name))[0] : 'Viewer';
                $survey = $surveysByUser->get($item->user_id);
                $flagReason = ! empty($flags['seek_violation'])
                    ? 'Seek attempt blocked'
                    : (! empty($flags['excessive_blur']) ? 'Excessive tab switch' : null);

                $sessions[] = [
                    'id' => $item->id,
                    'viewer_label' => "{$firstName} · #{$item->user_id}",
                    'city' => $user?->city ?? 'Unspecified',
                    'gender' => $genderLabel,
                    'age_group' => $bracket,
                    'watched_seconds' => round($watched, 1),
                    'duration_seconds' => $duration,
                    'watch_pct' => $watchPct,
                    'outcome' => $outcomeKey,
                    'flag_reason' => $flagReason,
                    'survey_answer' => $survey?->selected_answer,
                    'created_at' => $item->created_at?->toIso8601String(),
                ];
            }
        }

        $finalizeGroup = static function (array $rows, int $total) {
            return array_values(array_map(function ($row) use ($total) {
                $views = $row['views'];
                $row['pass_rate'] = $views > 0 ? round(($row['verified'] / $views) * 100, 1) : 0.0;
                $row['share'] = $total > 0 ? round(($views / $total) * 100, 1) : 0.0;
                return $row;
            }, array_filter($rows, fn ($r) => $r['views'] > 0)));
        };

        // Keep city map sorted descending by views
        uasort($cityMap, fn ($a, $b) => $b['views'] <=> $a['views']);

        $settledSpend = round($outcomes['verified_passed'] * $rewardPerView, 2);
        $unverifiedBlockedOrDropped = max(0, $totalViews - $outcomes['verified_passed']);
        $wastedSpendAvoided = round($unverifiedBlockedOrDropped * $rewardPerView, 2);
        $remainingBudget = (float) ($campaign->remaining_budget ?? 0.0);
        $estimatedRemainingViews = $rewardPerView > 0 ? (int) floor($remainingBudget / $rewardPerView) : 0;

        return [
            'outcomes' => $outcomes,
            'demographics' => [
                'cities' => $cityCountsLegacy,
                'city_breakdown' => $finalizeGroup($cityMap, $totalViews),
                'age_groups' => $finalizeGroup($ageMap, $totalViews),
                'genders' => $finalizeGroup($genderMap, $totalViews),
            ],
            'watch_retention' => array_map(
                fn ($bucket, $count) => [
                    'bucket' => $bucket,
                    'count' => $count,
                    'share' => $totalViews > 0 ? round(($count / $totalViews) * 100, 1) : 0.0,
                ],
                array_keys($retention),
                array_values($retention)
            ),
            'financial_summary' => [
                'budget' => (float) ($campaign->budget ?? 0.0),
                'remaining_budget' => $remainingBudget,
                'reward_per_view' => $rewardPerView,
                'settled_spend' => $settledSpend,
                'wasted_spend_avoided' => $wastedSpendAvoided,
                'estimated_remaining_views' => $estimatedRemainingViews,
                'avg_watched_seconds' => $totalViews > 0 ? round($watchedSum / $totalViews, 1) : 0.0,
                'duration_seconds' => $duration,
            ],
            'recent_sessions' => $sessions,
        ];
    }
}
