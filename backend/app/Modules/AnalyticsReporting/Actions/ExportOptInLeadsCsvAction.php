<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Actions;

use Symfony\Component\HttpFoundation\StreamedResponse;

class ExportOptInLeadsCsvAction
{
    public function execute(int $campaignId): StreamedResponse
    {
        // TODO: Stream CSV export of opted-in viewer leads
        return new StreamedResponse();
    }
}
