<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Console;

use App\Modules\AuthIdentity\Services\TelegramVerificationService;
use Illuminate\Console\Command;

class TelegramWebhookCommand extends Command
{
    protected $signature = 'telegram:webhook
        {url? : Full public HTTPS webhook URL (e.g. https://yourdomain.com/api/auth/telegram/webhook)}
        {--delete : Remove the active Telegram webhook so local polling works}
        {--drop-pending : Drop queued updates when deleting webhook}';

    protected $description = 'Register or remove the Telegram bot webhook URL for Gursha verification';

    public function handle(TelegramVerificationService $telegram): int
    {
        if ($this->option('delete')) {
            $result = $telegram->deleteWebhook((bool) $this->option('drop-pending'));
            $this->info(json_encode($result, JSON_PRETTY_PRINT));

            return ($result['ok'] ?? false) ? self::SUCCESS : self::FAILURE;
        }

        $url = trim((string) $this->argument('url'));
        if ($url === '') {
            $appUrl = rtrim((string) config('app.url'), '/');
            $url = "{$appUrl}/api/auth/telegram/webhook";
        }

        if (! str_starts_with($url, 'https://')) {
            $this->error("Telegram requires an HTTPS webhook URL. Got: {$url}");

            return self::FAILURE;
        }

        $result = $telegram->setWebhook($url);
        $this->info(json_encode($result, JSON_PRETTY_PRINT));

        return ($result['ok'] ?? false) ? self::SUCCESS : self::FAILURE;
    }
}
