<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Contracts;

interface AnalyticsAggregationInterface
{
    public function getMetrics(int $campaignId): array;
}
