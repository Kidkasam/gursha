<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Models;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use App\Modules\AuthIdentity\Notifications\ResetPasswordNotification;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\UserRole;
use Illuminate\Auth\Passwords\CanResetPassword as CanResetPasswordTrait;
use Illuminate\Contracts\Auth\CanResetPassword as CanResetPasswordContract;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property UserRole $role
 * @property Carbon|null $email_verified_at
 * @property Carbon|null $phone_verified_at
 * @property Carbon|null $suspended_at
 * @property Carbon|null $kyb_submitted_at
 * @property Carbon|null $advertiser_verified_at
 * @property Carbon|null $birth_date
 * @property Carbon|null $created_at
 * @property-read int|null $age
 * @property-read string|null $age_bracket
 */
class User extends Authenticatable implements CanResetPasswordContract
{
    use CanResetPasswordTrait, HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'phone',
        'email',
        'email_verified_at',
        'password',
        'phone_verified_at',
        'telegram_user_id',
        'role',
        'suspended_at',
        'suspension_reason',
        'company_name',
        'tin_number',
        'business_license_path',
        'kyb_status',
        'kyb_submitted_at',
        'advertiser_verified_at',
        'kyb_rejection_reason',
        'gender',
        'birth_date',
        'city',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'role' => UserRole::class,
            'password' => 'hashed',
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'suspended_at' => 'datetime',
            'kyb_submitted_at' => 'datetime',
            'advertiser_verified_at' => 'datetime',
            'telegram_user_id' => 'integer',
            'birth_date' => 'date',
        ];
    }

    public function getAgeAttribute(): ?int
    {
        return $this->birth_date?->age;
    }

    public function getAgeBracketAttribute(): ?string
    {
        $age = $this->age;
        if ($age === null) {
            return null;
        }

        if ($age <= 24) {
            return '18-24';
        }
        if ($age <= 34) {
            return '25-34';
        }
        if ($age <= 44) {
            return '35-44';
        }

        return '45+';
    }

    public function isViewer(): bool
    {
        return $this->role === UserRole::VIEWER;
    }

    public function isAdvertiser(): bool
    {
        return $this->role === UserRole::ADVERTISER;
    }

    public function isAdvertiserVerified(): bool
    {
        return $this->kyb_status === 'verified'
            || ($this->advertiser_verified_at !== null && $this->kyb_status !== 'rejected');
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::ADMIN;
    }

    public function isPhoneVerified(): bool
    {
        return $this->phone_verified_at !== null;
    }

    public function hasVerifiedEmail(): bool
    {
        return $this->email !== null && $this->email !== '' && $this->email_verified_at !== null;
    }

    public function isSuspended(): bool
    {
        return $this->suspended_at !== null;
    }

    public function campaigns(): HasMany
    {
        return $this->hasMany(Campaign::class, 'advertiser_id');
    }

    public function adInteractions(): HasMany
    {
        return $this->hasMany(AdInteraction::class, 'user_id');
    }

    public function surveyResponses(): HasMany
    {
        return $this->hasMany(SurveyResponse::class, 'user_id');
    }

    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(WalletLedger::class, 'user_id');
    }

    public function withdrawalRequests(): HasMany
    {
        return $this->hasMany(WithdrawalRequest::class, 'user_id');
    }

    public function buildPasswordResetUrl(string $token): string
    {
        $frontendUrl = rtrim((string) config('services.chapa.frontend_url', config('app.url')), '/');

        return "{$frontendUrl}/reset-password?token=" . urlencode($token) . '&email=' . urlencode((string) $this->email);
    }

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new ResetPasswordNotification($token, $this->buildPasswordResetUrl((string) $token)));
    }
}
