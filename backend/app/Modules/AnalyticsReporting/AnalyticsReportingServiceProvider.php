<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting;

use App\Modules\AnalyticsReporting\Commands\CaptureAnalyticsSnapshotCommand;
use App\Modules\AnalyticsReporting\Contracts\AnalyticsAggregationInterface;
use App\Modules\AnalyticsReporting\Services\AnalyticsAggregationService;
use Illuminate\Support\ServiceProvider;

class AnalyticsReportingServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(
            AnalyticsAggregationInterface::class,
            AnalyticsAggregationService::class
        );
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');

        if ($this->app->runningInConsole()) {
            $this->commands([
                CaptureAnalyticsSnapshotCommand::class,
            ]);
        }
    }
}
