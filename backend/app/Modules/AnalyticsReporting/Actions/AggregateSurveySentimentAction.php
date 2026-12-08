<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AntiCheatQuiz\Models\SurveyResponse;

class AggregateSurveySentimentAction
{
    /**
     * Aggregate market research 1-question survey answers into sentiment percentages.
     *
     * @param int $campaignId
     * @return array<string, float> Map of answer -> percentage (e.g. ['Favorable' => 75.0, ...])
     */
    public function execute(int $campaignId): array
    {
        $counts = SurveyResponse::query()
            ->where('campaign_id', $campaignId)
            ->selectRaw('selected_answer, COUNT(*) as count')
            ->groupBy('selected_answer')
            ->pluck('count', 'selected_answer')
            ->toArray();

        $totalResponses = array_sum($counts);

        if ($totalResponses === 0) {
            return [
                'Favorable' => 0.0,
                'Neutral' => 0.0,
                'Unfavorable' => 0.0,
            ];
        }

        $percentages = [];
        foreach ($counts as $answer => $count) {
            $percentages[(string) $answer] = round(((int) $count / $totalResponses) * 100, 1);
        }

        return $percentages;
    }
}
