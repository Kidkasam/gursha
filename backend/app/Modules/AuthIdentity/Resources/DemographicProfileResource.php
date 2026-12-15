<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DemographicProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'name' => $this->resource->name ?? null,
            'email' => $this->resource->email ?? null,
            'email_verified' => ($this->resource->email_verified_at ?? null) !== null,
            'company_name' => $this->resource->company_name ?? null,
            'birth_date' => $this->resource->birth_date?->format('Y-m-d') ?? null,
            'age' => $this->resource->age ?? null,
            'age_bracket' => $this->resource->age_bracket ?? null,
            'gender' => $this->resource->gender ?? null,
            'city' => $this->resource->city ?? null,
        ];
    }
}
