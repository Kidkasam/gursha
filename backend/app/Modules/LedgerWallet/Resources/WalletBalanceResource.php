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
            'available_balance' => $this->resource->availableBalance->amount,
            'locked_balance' => $this->resource->lockedBalance->amount,
            'threshold_met' => $this->resource->availableBalance->amount >= 100.0,
        ];
    }
}
