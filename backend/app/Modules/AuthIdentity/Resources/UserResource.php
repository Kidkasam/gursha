<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'role' => $this->role instanceof \BackedEnum ? $this->role->value : $this->role,
            'company_name' => $this->company_name,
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
