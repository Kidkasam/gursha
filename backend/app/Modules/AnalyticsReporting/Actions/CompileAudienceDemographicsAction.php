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

    private const RECENT_SESSION_LIMIT = 40;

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

        $recentInteractions = AdInteraction::query()
            ->with('user:id,name,city,gender,birth_date')
            ->where('campaign_id', $campaign->id)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(self::RECENT_SESSION_LIMIT)
            ->get();

        $recentUserIds = $recentInteractions->pluck('user_id')->filter()->unique()->values()->all();

        $surveysByUser = $recentUserIds === []
            ? collect()
            : SurveyResponse::query()
                ->where('campaign_id', $campaign->id)
                ->whereIn('user_id', $recentUserIds)
                ->orderByDesc('id')
                ->get(['id', 'user_id', 'selected_answer'])
                ->unique('user_id')
                ->keyBy('user_id');

        $totalViews = 0;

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

        $stream = AdInteraction::query()
            ->with('user:id,city,gender,birth_date')
            ->where('campaign_id', $campaign->id)
            ->select(['id', 'user_id', 'watched_seconds', 'completed', 'quiz_passed', 'telemetry_flags'])
            ->lazyById(500);

        foreach ($stream as $item) {
            $totalViews++;
            $user = $item->user;
            $flags = $item->telemetry_flags ?? [];
            $isCompleted = (bool) $item->completed;
            $isVerified = $isCompleted && (bool) $item->quiz_passed;

            [$outcomeKey] = $this->resolveOutcomeAndFlag($flags, $isCompleted, $isVerified);
            $outcomes[$outcomeKey]++;

            // Watch depth retention bucket
            [$watched, $watchPct] = $this->computeWatchProgress($item->watched_seconds, $isCompleted, $duration);
            $watchedSum += $watched;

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
            $genderLabel = $this->normalizeGender($user?->gender);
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
        }

        $sessions = [];
        foreach ($recentInteractions as $item) {
            $user = $item->user;
            $flags = $item->telemetry_flags ?? [];
            $isCompleted = (bool) $item->completed;
            $isVerified = $isCompleted && (bool) $item->quiz_passed;
            [$outcomeKey, $flagReason] = $this->resolveOutcomeAndFlag($flags, $isCompleted, $isVerified);
            [$watched, $watchPct] = $this->computeWatchProgress($item->watched_seconds, $isCompleted, $duration);
            $firstName = $user?->name ? explode(' ', trim($user->name))[0] : 'Viewer';
            $survey = $surveysByUser->get($item->user_id);

            $sessions[] = [
                'id' => $item->id,
                'viewer_label' => "{$firstName} · #{$item->user_id}",
                'city' => $user?->city ?? 'Unspecified',
                'gender' => $this->normalizeGender($user?->gender),
                'age_group' => $user?->age_bracket ?? 'Unspecified',
                'watched_seconds' => round($watched, 1),
                'duration_seconds' => $duration,
                'watch_pct' => $watchPct,
                'outcome' => $outcomeKey,
                'flag_reason' => $flagReason,
                'survey_answer' => $survey?->selected_answer,
                'created_at' => $item->created_at?->toIso8601String(),
            ];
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

    /**
     * Determine viewer outcome key and human-readable telemetry flag reason.
     *
     * @param  array<string, mixed>  $flags
     * @return array{0: string, 1: ?string}
     */
    private function resolveOutcomeAndFlag(array $flags, bool $isCompleted, bool $isVerified): array
    {
        $isFlagged = ! empty($flags['seek_violation']) || ! empty($flags['excessive_blur']);

        if ($isVerified) {
            return ['verified_passed', null];
        }

        if ($isFlagged) {
            $reason = ! empty($flags['seek_violation'])
                ? 'Seek attempt blocked'
                : 'Excessive tab switch';

            return ['flagged_anti_cheat', $reason];
        }

        if ($isCompleted) {
            return ['quiz_failed', null];
        }

        return ['dropped_early', null];
    }

    /**
     * Compute clamped watch seconds and watch completion percentage.
     *
     * @return array{0: float, 1: int}
     */
    private function computeWatchProgress(mixed $watchedSeconds, bool $isCompleted, int $duration): array
    {
        $watched = (float) ($watchedSeconds ?? ($isCompleted ? $duration : 0.0));
        $watchPct = $isCompleted
            ? 100
            : (int) min(99, max(0, round(($watched / $duration) * 100)));

        return [$watched, $watchPct];
    }

    /**
     * Normalize stored gender string into fixed demographic bucket labels.
     */
    private function normalizeGender(?string $rawGender): string
    {
        return match (strtolower((string) ($rawGender ?? ''))) {
            'male' => 'Male',
            'female' => 'Female',
            default => 'Unspecified',
        };
    }
}
