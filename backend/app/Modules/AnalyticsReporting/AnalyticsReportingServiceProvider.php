<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting;

use Illuminate\Support\ServiceProvider;

class AnalyticsReportingServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Register AnalyticsReporting bindings
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');
    }
}
