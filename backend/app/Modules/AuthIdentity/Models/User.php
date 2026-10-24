<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Models;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\SurveyResponse;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\UserRole;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'phone',
        'password',
        'phone_verified_at',
        'role',
        'company_name',
        'gender',
        'age_bracket',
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
            'phone_verified_at' => 'datetime',
        ];
    }

    public function isViewer(): bool
    {
        return $this->role === UserRole::VIEWER;
    }

    public function isAdvertiser(): bool
    {
        return $this->role === UserRole::ADVERTISER;
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::ADMIN;
    }

    public function isPhoneVerified(): bool
    {
        return $this->phone_verified_at !== null;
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
}
