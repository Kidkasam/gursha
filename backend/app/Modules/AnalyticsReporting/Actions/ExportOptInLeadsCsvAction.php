<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExportOptInLeadsCsvAction
{
    /**
     * Stream a CSV export of market research survey leads for an advertiser's campaign.
     */
    public function execute(int $campaignId): StreamedResponse
    {
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => sprintf('attachment; filename="campaign_%d_leads_%s.csv"', $campaignId, date('Y-m-d')),
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return new StreamedResponse(function () use ($campaignId) {
            $handle = fopen('php://output', 'w');

            // UTF-8 BOM for Excel / Unicode compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            // CSV Header Row
            fputcsv($handle, [
                'Lead ID',
                'Viewer ID',
                'Phone Number',
                'City',
                'Gender',
                'Age Group',
                'Campaign Title',
                'Survey Question',
                'Selected Answer',
                'Submitted At',
            ]);

            // Stream rows in chunks to prevent memory exhaustion
            SurveyResponse::query()
                ->with(['user', 'campaign'])
                ->where('campaign_id', $campaignId)
                ->orderBy('created_at', 'desc')
                ->chunk(200, function ($responses) use ($handle) {
                    foreach ($responses as $item) {
                        fputcsv($handle, [
                            $item->id,
                            $item->user_id ?? 'Anonymous',
                            $this->sanitizeCsvCell($item->user?->phone ?? 'N/A'),
                            $this->sanitizeCsvCell($item->user?->city ?? 'N/A'),
                            $this->sanitizeCsvCell($item->user?->gender ?? 'N/A'),
                            $this->sanitizeCsvCell($item->user?->age_bracket ?? 'N/A'),
                            $this->sanitizeCsvCell($item->campaign?->title ?? 'N/A'),
                            $this->sanitizeCsvCell($item->question),
                            $this->sanitizeCsvCell($item->selected_answer),
                            $item->created_at?->toIso8601String() ?? '',
                        ]);
                    }
                });

            fclose($handle);
        }, 200, $headers);
    }

    private function sanitizeCsvCell(mixed $value): string
    {
        $text = str_replace(["\r", "\n"], ' ', (string) $value);
        $trimmed = ltrim($text);

        if ($trimmed !== '' && in_array($trimmed[0], ['=', '+', '-', '@', "\t"], true)) {
            return "'" . $text;
        }

        return $text;
    }
}
