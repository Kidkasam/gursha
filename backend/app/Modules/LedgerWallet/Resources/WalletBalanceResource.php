<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WalletBalanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'available_balance' => $this->resource->availableBalance ?? 0,
            'locked_balance' => $this->resource->lockedBalance ?? 0,
            'threshold_met' => ($this->resource->availableBalance ?? 0) >= 100,
        ];
    }
}
