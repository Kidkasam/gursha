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
            'age_bracket' => $this->resource->age_bracket ?? null,
            'gender' => $this->resource->gender ?? null,
            'city' => $this->resource->city ?? null,
        ];
    }
}
