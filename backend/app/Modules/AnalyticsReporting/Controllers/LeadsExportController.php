<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\ExportOptInLeadsCsvAction;
use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LeadsExportController extends Controller
{
    /**
     * GET /api/analytics/campaign/{id}/leads/csv
     * Stream CSV export of market research survey leads.
     */
    public function export(Request $request, int $campaignId, ExportOptInLeadsCsvAction $action): StreamedResponse
    {
        $campaign = Campaign::findOrFail($campaignId);
        $user = $request->user();

        // BOLA check: Only the owning advertiser or system administrator can export private leads
        if (! $user->isAdmin() && (int) $campaign->advertiser_id !== (int) $user->id) {
            abort(403, 'Unauthorized access to campaign leads.');
        }

        return $action->execute($campaignId);
    }
}
