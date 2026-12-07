<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ResetPasswordNotification extends Notification
{
    public function __construct(
        public readonly string $token,
        public readonly string $resetUrl
    ) {}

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
            ->line('If you did not request a password reset, you can safely ignore this email.');
    }
}
