<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity;

use App\Modules\AuthIdentity\Console\TelegramPollCommand;
use App\Modules\AuthIdentity\Console\TelegramWebhookCommand;
use App\Modules\AuthIdentity\Contracts\UserTargetingInterface;
use App\Modules\AuthIdentity\Services\UserTargetingService;
use Illuminate\Support\ServiceProvider;

class AuthIdentityServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(
            UserTargetingInterface::class,
            UserTargetingService::class
        );
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');

        if ($this->app->runningInConsole()) {
            $this->commands([
                TelegramPollCommand::class,
                TelegramWebhookCommand::class,
            ]);
        }
    }
}
