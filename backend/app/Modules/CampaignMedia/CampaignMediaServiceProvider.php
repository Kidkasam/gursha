<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia;

use App\Modules\CampaignMedia\Actions\DeductCampaignBudgetAction;
use App\Modules\CampaignMedia\Contracts\CampaignBudgetInterface;
use Illuminate\Support\ServiceProvider;

class CampaignMediaServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(
            CampaignBudgetInterface::class,
            DeductCampaignBudgetAction::class
        );
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');
    }
}
