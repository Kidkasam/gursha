<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Resources;

use App\Modules\AuthIdentity\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $canViewSensitiveKyb = $request->user()?->isAdmin()
            || ($request->user() !== null && (int) $request->user()->id === (int) $this->id)
            || $request->routeIs('api.auth.login', 'api.auth.register');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'email_verified' => $this->email_verified_at !== null,
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'role' => $this->role instanceof \BackedEnum ? $this->role->value : $this->role,
            'suspended' => $this->suspended_at !== null,
            'suspended_at' => $this->suspended_at?->toISOString(),
            'suspension_reason' => $this->when($request->user()?->isAdmin(), $this->suspension_reason),
            'company_name' => $this->company_name,
            'tin_number' => $this->when($canViewSensitiveKyb, $this->tin_number),
            'has_business_license' => ! empty($this->business_license_path),
            'kyb_status' => $this->kyb_status ?? ($this->isAdvertiserVerified() ? 'verified' : 'unverified'),
            'kyb_submitted_at' => $this->kyb_submitted_at?->toISOString(),
            'advertiser_verified' => $this->isAdvertiserVerified(),
            'advertiser_verified_at' => $this->advertiser_verified_at?->toISOString(),
            'kyb_rejection_reason' => $this->when($canViewSensitiveKyb, $this->kyb_rejection_reason),
            'gender' => $this->gender,
            'birth_date' => $this->birth_date?->format('Y-m-d'),
            'age' => $this->age,
            'age_bracket' => $this->age_bracket,
            'city' => $this->city,
            'phone_verified' => $this->phone_verified_at !== null,
            'telegram_linked' => $this->telegram_user_id !== null,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
