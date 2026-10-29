<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\ExportOptInLeadsCsvAction;
use App\Modules\CampaignMedia\Models\Campaign;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LeadsExportController extends Controller
{
    /**
     * GET /api/analytics/campaign/{id}/leads/csv
     * Stream CSV export of market research survey leads.
     */
    public function export(int $campaignId, ExportOptInLeadsCsvAction $action): StreamedResponse
    {
        Campaign::findOrFail($campaignId);

        return $action->execute($campaignId);
    }
}
