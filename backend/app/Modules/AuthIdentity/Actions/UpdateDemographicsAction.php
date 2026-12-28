<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\DTOs\UserDemographicDTO;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Services\EmailVerificationService;
use Illuminate\Support\Facades\Cache;

class UpdateDemographicsAction
{
    public function __construct(
        private readonly ?EmailVerificationService $emailVerificationService = null
    ) {}

    public function execute(User $user, UserDemographicDTO $dto): bool
    {
        $payload = array_filter([
            'name' => $dto->name !== null && trim($dto->name) !== '' ? trim($dto->name) : null,
            'email' => $dto->email !== null && trim($dto->email) !== '' ? strtolower(trim($dto->email)) : null,
            'company_name' => $dto->companyName !== null ? trim($dto->companyName) : null,
            'birth_date' => $dto->birthDate,
            'gender' => $dto->gender,
            'city' => $dto->city,
        ], fn ($val) => $val !== null);

        $emailChanged = isset($payload['email']) && $payload['email'] !== strtolower((string) ($user->email ?? ''));
        if ($emailChanged) {
            $payload['email_verified_at'] = null;
        }

        if (! empty($payload)) {
            $user->forceFill($payload)->save();
        }

        if ($emailChanged) {
            Cache::forget("email_verify_cooldown:{$user->id}");
            ($this->emailVerificationService ?? app(EmailVerificationService::class))
                ->sendVerification($user->fresh(), respectCooldown: false);
        }

        return true;
    }
}
