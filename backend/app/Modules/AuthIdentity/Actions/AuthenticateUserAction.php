<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthenticateUserAction
{
    public function verifyCredentials(array $credentials): User
    {
        $phone = $credentials['phone'];
        $altPhone = str_starts_with($phone, '0')
            ? '+251'.substr($phone, 1)
            : (str_starts_with($phone, '+251') ? '0'.substr($phone, 4) : $phone);

        $user = User::where('phone', $phone)->orWhere('phone', $altPhone)->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'phone' => ['The provided credentials do not match our records.'],
            ]);
        }

        return $user;
    }

    public function execute(array $credentials, bool $issueToken = true): array
    {
        $user = $this->verifyCredentials($credentials);
        $token = $issueToken ? $user->createToken('auth-token')->plainTextToken : null;

        return [
            'user' => $user,
            'token' => $token,
        ];
    }
}
