<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz;

use App\Modules\AntiCheatQuiz\Commands\ReleaseStaleBudgetReservationsCommand;
use Illuminate\Support\ServiceProvider;

class AntiCheatQuizServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Register AntiCheatQuiz bindings
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__ . '/Routes/api.php');
        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');
        $this->loadMigrationsFrom(__DIR__ . '/Database/Migrations');

        if ($this->app->runningInConsole()) {
            $this->commands([
                ReleaseStaleBudgetReservationsCommand::class,
            ]);
        }
    }
}
