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

        return (new MailMessage)
            ->subject('Reset your Gursha password')
            ->greeting('Selam '.($notifiable->name ?? 'there').',')
            ->line('We received a request to reset the password for your Gursha account.')
            ->action('Reset Password', $this->resetUrl)
            ->line("This password reset link expires in {$expireMinutes} minutes.")
            ->line('If you did not request a password reset, you can safely ignore this email.')
            ->withSymfonyMessage(function (Email $message): void {
                // Prevent mail clients like Gmail from grouping distinct reset emails into one thread
                $message->getHeaders()->addTextHeader('X-Entity-Ref-ID', substr(hash('sha256', $this->token), 0, 24));
            });
    }
}
