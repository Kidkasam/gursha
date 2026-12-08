<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet;

use Illuminate\Support\ServiceProvider;

class LedgerWalletServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(
            \App\Modules\LedgerWallet\Contracts\WalletBalanceInterface::class,
            \App\Modules\LedgerWallet\Services\WalletBalanceService::class
        );
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');
    }
}
