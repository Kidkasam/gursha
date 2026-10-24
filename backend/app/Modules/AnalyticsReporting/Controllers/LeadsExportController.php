<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AnalyticsReporting\Actions\ExportOptInLeadsCsvAction;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LeadsExportController extends Controller
{
    public function export(int $campaignId, ExportOptInLeadsCsvAction $action): StreamedResponse
    {
        // TODO: Download leads CSV
        return $action->execute($campaignId);
    }
}
