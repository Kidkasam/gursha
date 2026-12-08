<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement;

use App\Modules\PayoutDisbursement\Commands\ProcessDailyPayoutsCommand;
use App\Modules\PayoutDisbursement\Commands\ReconcilePendingPayoutsCommand;
use Illuminate\Support\ServiceProvider;

class PayoutDisbursementServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Register PayoutDisbursement services
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');

        if ($this->app->runningInConsole()) {
            $this->commands([
                ProcessDailyPayoutsCommand::class,
                ReconcilePendingPayoutsCommand::class,
            ]);
        }
    }
}
