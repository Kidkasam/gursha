<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Console;

use App\Modules\AuthIdentity\Services\TelegramVerificationService;
use Illuminate\Console\Command;
use Throwable;

class TelegramPollCommand extends Command
{
    protected $signature = 'telegram:poll
        {--fresh : Delete any active webhook before polling}
        {--once : Fetch once and exit (useful for smoke tests)}';

    protected $description = 'Long-poll Telegram bot updates locally on localhost without an HTTPS webhook';

    public function handle(TelegramVerificationService $telegram): int
    {
        if (! $telegram->isConfigured()) {
            $this->error('TELEGRAM_BOT_TOKEN or TELEGRAM_BOT_USERNAME is missing in backend/.env.');

            return self::FAILURE;
        }

        if ($this->option('fresh')) {
            $res = $telegram->deleteWebhook();
            $this->info('Cleared existing webhook: ' . ($res['description'] ?? 'OK'));
        }

        $botUsername = ltrim((string) config('services.telegram.bot_username'), '@');
        $this->info("Listening for @{$botUsername} verification messages... (Press Ctrl+C to stop)");

        $offset = 0;

        do {
            try {
                $updates = $telegram->pollUpdatesOnce($offset, $this->option('once') ? 1 : 3);

                foreach ($updates as $update) {
                    $updateId = (int) ($update['update_id'] ?? 0);
                    $offset = max($offset, $updateId + 1);

                    $from = $update['message']['from']['username']
                        ?? $update['message']['from']['id']
                        ?? 'unknown';
                    $kind = isset($update['message']['contact']) ? 'contact' : 'message';
                    $this->line("[update #{$updateId}] {$kind} from {$from}");

                    $telegram->handleUpdate($update);
                }

                if (! $this->option('once') && empty($updates)) {
                    sleep(1);
                }
            } catch (Throwable $e) {
                $this->warn('Polling error: ' . TelegramVerificationService::redactToken($e->getMessage()));
                if ($this->option('once')) {
                    return self::FAILURE;
                }
                sleep(1);
            }
        } while (! $this->option('once'));

        return self::SUCCESS;
    }
}
