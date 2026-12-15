<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Commands;

use App\Modules\AnalyticsReporting\Actions\SnapshotAnalyticsAction;
use Illuminate\Console\Command;

class CaptureAnalyticsSnapshotCommand extends Command
{
    protected $signature = 'analytics:snapshot {--days=30 : Reporting lookback window in days}';

    protected $description = 'Persist pre-computed platform and per-campaign analytics snapshots to analytics_reports.';

    public function handle(SnapshotAnalyticsAction $action): int
    {
        $days = max(1, (int) $this->option('days'));
        $result = $action->execute($days);

        $this->info(sprintf(
            'Captured platform snapshot #%d and %d campaign snapshot(s).',
            $result['platform_report_id'],
            $result['campaign_reports_count']
        ));

        return self::SUCCESS;
    }
}
