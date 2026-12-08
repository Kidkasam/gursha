<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Symfony\Component\Mime\Email;

class ResetPasswordNotification extends Notification implements ShouldQueue, ShouldBeEncrypted
{
    use Queueable;

    public int $tries = 3;

    /**
     * @var list<int>
     */
    public array $backoff = [10, 60];

    public function __construct(
        public readonly string $token,
        public readonly string $resetUrl
    ) {
        $this->afterCommit();
    }

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $expireMinutes = (int) config('auth.passwords.users.expire', 60);
        $frontendUrl = rtrim((string) (config('services.chapa.frontend_url') ?: config('app.url')), '/');

        return (new MailMessage)
            ->subject('Reset your Gursha password')
            ->view(
                [
                    'html' => 'emails.auth.reset-password',
                    'text' => 'emails.auth.reset-password-text',
                ],
                [
                    'recipientName' => $notifiable->name ?? 'there',
                    'recipientEmail' => (string) ($notifiable->email ?? ''),
                    'resetUrl' => $this->resetUrl,
                    'expireMinutes' => $expireMinutes,
                    'loginUrl' => "{$frontendUrl}/login",
                    'supportUrl' => "{$frontendUrl}/#contact",
                    'privacyUrl' => "{$frontendUrl}/privacy",
                ]
            )
            ->withSymfonyMessage(function (Email $message): void {
                // Prevent mail clients like Gmail from grouping distinct reset emails into one thread
                $message->getHeaders()->addTextHeader('X-Entity-Ref-ID', substr(hash('sha256', $this->token), 0, 24));
            });
    }
}
