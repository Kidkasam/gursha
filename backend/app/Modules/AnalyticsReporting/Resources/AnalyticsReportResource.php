<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AnalyticsReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'brand_recall_rate' => $this->resource['brand_recall_rate'] ?? 0,
            'sentiment' => $this->resource['sentiment'] ?? [],
        ];
    }
}
