<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Actions;

use App\Modules\AuthIdentity\Events\UserRegisteredEvent;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Services\EmailVerificationService;
use App\Shared\Enums\UserRole;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\UploadedMediaValidator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Throwable;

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
        $businessLicense = ($role === UserRole::ADVERTISER && ($data['business_license'] ?? null) instanceof UploadedFile)
            ? $data['business_license']
            : null;

        $user = new User;
        $user->forceFill([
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
        $user->save();

        Cache::forget('admin:users:summary');

        if ($businessLicense !== null) {
            try {
                ['extension' => $extension] = UploadedMediaValidator::resolveExtension(
                    $businessLicense,
                    ['pdf', 'jpg', 'jpeg', 'png'],
                    'pdf'
                );
                $disk = (string) config('filesystems.media_disk', 'local');
                $directory = 'kyb-documents/' . (int) $user->id;
                $filename = Str::uuid()->toString() . '.' . $extension;
                $storedPath = UploadedMediaValidator::storePrivateFile($businessLicense, $disk, $directory, $filename);

                $user->forceFill([
                    'business_license_path' => $storedPath,
                    'kyb_status' => 'pending',
                    'kyb_submitted_at' => now(),
                ])->save();

                AuditLogger::record(
                    action: 'ADVERTISER_KYB_SUBMITTED',
                    targetType: User::class,
                    targetId: $user->id,
                    payload: [
                        'company_name' => $companyName,
                        'tin_number' => $tinNumber,
                        'has_document' => true,
                        'source' => 'registration',
                    ],
                    userId: $user->id
                );
            } catch (Throwable $e) {
                $user->delete();
                throw $e;
            }
        }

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
