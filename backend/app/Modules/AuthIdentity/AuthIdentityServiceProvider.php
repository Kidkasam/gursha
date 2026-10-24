<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity;

use Illuminate\Support\ServiceProvider;

class AuthIdentityServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Bind interfaces and contracts
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');
    }
}
