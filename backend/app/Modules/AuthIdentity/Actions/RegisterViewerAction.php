<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Events\UserRegisteredEvent;
use App\Modules\AuthIdentity\Models\User;
use App\Shared\Enums\UserRole;

class RegisterViewerAction
{
    public function execute(array $data): User
    {
        $user = User::create([
            'name' => $data['name'],
            'phone' => $data['phone'],
            'password' => $data['password'],
            'role' => UserRole::VIEWER,
            'gender' => $data['gender'] ?? null,
            'age_bracket' => $data['age_bracket'] ?? null,
            'city' => $data['city'] ?? null,
            'phone_verified_at' => now(),
        ]);
        event(new UserRegisteredEvent($user));
        return $user;
        
    }
}
