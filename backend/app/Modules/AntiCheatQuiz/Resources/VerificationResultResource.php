<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VerificationResultResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'verified' => $this->resource->verified ?? false,
            'reward_amount' => $this->resource->reward_amount ?? 0,
        ];
    }
}
