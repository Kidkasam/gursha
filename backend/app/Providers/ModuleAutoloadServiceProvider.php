<?php

declare(strict_types=1);

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use App\Modules\AuthIdentity\AuthIdentityServiceProvider;
use App\Modules\CampaignMedia\CampaignMediaServiceProvider;
use App\Modules\AntiCheatQuiz\AntiCheatQuizServiceProvider;
use App\Modules\LedgerWallet\LedgerWalletServiceProvider;
use App\Modules\PayoutDisbursement\PayoutDisbursementServiceProvider;
use App\Modules\AnalyticsReporting\AnalyticsReportingServiceProvider;

class ModuleAutoloadServiceProvider extends ServiceProvider
{
    protected array $providers = [
        AuthIdentityServiceProvider::class,
        CampaignMediaServiceProvider::class,
        AntiCheatQuizServiceProvider::class,
        LedgerWalletServiceProvider::class,
        PayoutDisbursementServiceProvider::class,
        AnalyticsReportingServiceProvider::class,
    ];

    public function register(): void
    {
        foreach ($this->providers as $provider) {
            $this->app->register($provider);
        }
    }

    public function boot(): void
    {
        //
    }
}
