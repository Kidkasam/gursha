<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WithdrawalRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id ?? null,
            'amount' => $this->resource->amount ?? null,
            'method' => $this->resource->method ?? null,
            'status' => $this->resource->status ?? null,
        ];
    }
}
