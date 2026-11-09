<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Commands;

use App\Modules\PayoutDisbursement\Actions\ProcessDailyPayoutBatchAction;
use Illuminate\Console\Command;

class ProcessDailyPayoutsCommand extends Command
{
    protected $signature = 'payouts:process-batch {--limit=50 : Maximum number of pending payouts to process}';

    protected $description = 'Process a batch of pending viewer withdrawal requests';

    public function handle(ProcessDailyPayoutBatchAction $action): int
    {
        $limit = (int) $this->option('limit');
        $this->info("Starting daily payout batch (Limit: {$limit})...");

        $stats = $action->execute($limit);

        $this->table(
            ['Total Evaluated', 'Disbursed', 'Rejected / Refunded', 'Retried'],
            [[$stats['total'], $stats['disbursed'], $stats['rejected'], $stats['retried']]]
        );

        return self::SUCCESS;
    }
}
