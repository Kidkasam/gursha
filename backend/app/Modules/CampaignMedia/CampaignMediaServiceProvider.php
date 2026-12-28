<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia;

use App\Modules\CampaignMedia\Commands\ExpireEndedCampaignsCommand;
use App\Modules\CampaignMedia\Commands\PruneOrphanCampaignMediaCommand;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use App\Modules\CampaignMedia\Services\CampaignBudgetService;
use Illuminate\Support\ServiceProvider;

class CampaignMediaServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(
            CampaignBudgetInterface::class,
            CampaignBudgetService::class
        );
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');

        if ($this->app->runningInConsole()) {
            $this->commands([
                ExpireEndedCampaignsCommand::class,
                PruneOrphanCampaignMediaCommand::class,
            ]);
        }
    }
}
