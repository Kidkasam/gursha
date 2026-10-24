<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia;

use Illuminate\Support\ServiceProvider;

class CampaignMediaServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Register CampaignMedia contracts
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');
    }
}
