<?php

declare(strict_types=1);

namespace App\Shared\Support;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;
use Throwable;

final class LifecycleNotifier
{
    /**
     * Dispatch a notification only when the recipient has a verified email address.
     */
    public static function notifyIfEmailVerified(?object $user, Notification $notification): void
    {
        if ($user === null || ! method_exists($user, 'hasVerifiedEmail') || ! $user->hasVerifiedEmail()) {
            return;
        }

        try {
            $user->notify($notification);
        } catch (Throwable $e) {
            Log::warning('Failed to dispatch lifecycle email notification', [
                'user_id' => $user->id ?? null,
                'notification' => $notification::class,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
