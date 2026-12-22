<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Events\UserRegisteredEvent;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Services\EmailVerificationService;
use App\Shared\Enums\UserRole;

class RegisterViewerAction
{
    public function __construct(
        private readonly SendPhoneOtpAction $sendPhoneOtpAction,
        private readonly ?EmailVerificationService $emailVerificationService = null
    ) {}

    /**
     * Register a user, dispatch initial OTP & verification email, and return both user and OTP.
     *
     * @return array{user: User, otp: string}
     */
    public function executeWithOtp(array $data): array
    {
        $requestedRole = strtolower(trim((string) ($data['role'] ?? 'viewer')));
        $role = $requestedRole === UserRole::ADVERTISER->value
            ? UserRole::ADVERTISER
            : UserRole::VIEWER;

        $companyName = isset($data['company_name']) && trim((string) $data['company_name']) !== ''
            ? trim((string) $data['company_name'])
            : null;
        $tinNumber = isset($data['tin_number']) && trim((string) $data['tin_number']) !== ''
            ? trim((string) $data['tin_number'])
            : null;

        $user = User::create([
            'name' => $data['name'],
            'phone' => $data['phone'],
            'email' => isset($data['email']) ? strtolower(trim((string) $data['email'])) : null,
            'password' => $data['password'],
            'role' => $role,
            'company_name' => $companyName,
            'tin_number' => $role === UserRole::ADVERTISER ? $tinNumber : null,
            'kyb_status' => 'unverified',
            'gender' => $data['gender'] ?? null,
            'birth_date' => $data['birth_date'] ?? null,
            'city' => $data['city'] ?? null,
            'phone_verified_at' => null,
        ]);

        $otp = $this->sendPhoneOtpAction->execute($user->phone);

        if (! empty($user->email)) {
            ($this->emailVerificationService ?? app(EmailVerificationService::class))
                ->sendVerification($user, respectCooldown: false);
        }

        event(new UserRegisteredEvent($user));

        return [
            'user' => $user,
            'otp' => $otp,
        ];
    }

    public function execute(array $data): User
    {
        return $this->executeWithOtp($data)['user'];
    }
}
