<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Events\UserRegisteredEvent;
use App\Modules\AuthIdentity\Models\User;
use App\Shared\Enums\UserRole;

class RegisterViewerAction
{
    public function __construct(
        private readonly SendPhoneOtpAction $sendPhoneOtpAction
    ) {}

    public function execute(array $data): User
    {
        $user = User::create([
            'name' => $data['name'],
            'phone' => $data['phone'],
            'email' => isset($data['email']) ? strtolower(trim((string) $data['email'])) : null,
            'password' => $data['password'],
            'role' => UserRole::VIEWER,
            'gender' => $data['gender'] ?? null,
            'birth_date' => $data['birth_date'] ?? null,
            'city' => $data['city'] ?? null,
            'phone_verified_at' => null,
        ]);

        $this->sendPhoneOtpAction->execute($user->phone);

        event(new UserRegisteredEvent($user));

        return $user;
    }
}
