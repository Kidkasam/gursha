<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet;

use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\LedgerWallet\Services\WalletBalanceService;
use Illuminate\Support\ServiceProvider;

class LedgerWalletServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(
            WalletBalanceInterface::class,
            WalletBalanceService::class
        );
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');
    }
}
