<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Commands;

use App\Modules\PayoutDisbursement\Actions\ReconcilePendingPayoutsAction;
use Illuminate\Console\Command;

class ReconcilePendingPayoutsCommand extends Command
{
    protected $signature = 'payouts:reconcile {--minutes=15 : Age in minutes to consider a processing payout stuck}';

    protected $description = 'Reconcile stuck in-flight processing payouts with payment gateways and refund failed ones';

    public function handle(ReconcilePendingPayoutsAction $action): int
    {
        $minutes = (int) $this->option('minutes');
        $this->info("Scanning for stuck processing payouts older than {$minutes} minutes...");

        $stats = $action->execute($minutes);

        $this->table(
            ['Evaluated', 'Finalized Completed', 'Rejected & Refunded', 'Still Pending'],
            [[$stats['evaluated'], $stats['completed'], $stats['refunded'], $stats['pending']]]
        );

        return self::SUCCESS;
    }
}
