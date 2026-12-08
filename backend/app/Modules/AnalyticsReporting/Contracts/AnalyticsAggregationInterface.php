<?php

declare(strict_types=1);

namespace App\Modules\AnalyticsReporting\Contracts;

use App\Modules\AnalyticsReporting\DTOs\AnalyticsMetricsDTO;

interface AnalyticsAggregationInterface
{
    /**
     * Get compiled campaign engagement, recall, and sentiment metrics.
     */
    public function getMetrics(int $campaignId): AnalyticsMetricsDTO;

    /**
     * Get macro platform financials and antifraud control metrics.
     */
    public function getPlatformOverview(): array;
}
