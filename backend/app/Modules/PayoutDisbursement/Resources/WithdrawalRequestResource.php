<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Resources;

use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WithdrawalRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'reference' => $this->resource->reference,
            'amount' => $this->resource->amount,
            'method' => $this->resource->method instanceof PayoutMethod
                ? $this->resource->method->value
                : $this->resource->method,
            'account_number' => $this->resource->account_number,
            'status' => $this->resource->status instanceof WithdrawalStatus
                ? $this->resource->status->value
                : $this->resource->status,
            'gateway_reference' => $this->resource->gateway_reference,
            'batch_reference' => $this->resource->batch_reference,
            'failure_reason' => $this->resource->failure_reason,
            'settlement_note' => $this->resource->settlement_note,
            'processed_at' => $this->resource->processed_at?->toIso8601String(),
            'created_at' => $this->resource->created_at?->toIso8601String(),
        ];
    }
}
