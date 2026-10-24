<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\DTOs;

final readonly class AnalyticsMetricsDTO
{
    public function __construct(
        public float $brandRecallRate,
        public array $sentimentScores,
        public array $demographicsBreakdown
    ) {}
}
