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
            'id' => $this->resource->id ?? null,
            'name' => $this->resource->name ?? null,
            'phone' => $this->resource->phone ?? null,
        ];
    }
}
