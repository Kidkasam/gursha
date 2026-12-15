<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Resources;

use App\Modules\LedgerWallet\Models\WalletLedger;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin WalletLedger
 */
class WalletLedgerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type->value,
            'amount' => (float) $this->amount,
            'reference' => $this->reference,
            'balance_after' => (float) $this->balance_after,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
