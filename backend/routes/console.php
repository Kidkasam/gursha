<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Schedule background tasks
Schedule::command('campaigns:release-stale-holds')->everyFiveMinutes();
Schedule::command('campaigns:expire-ended')->everyFifteenMinutes();
Schedule::command('campaigns:prune-orphan-media')->dailyAt('03:00');
Schedule::command('payouts:reconcile --minutes=15')->everyFifteenMinutes();
Schedule::command('payouts:process-batch --limit=100')->dailyAt('02:00');
Schedule::command('analytics:snapshot --days=30')->dailyAt('01:30');
