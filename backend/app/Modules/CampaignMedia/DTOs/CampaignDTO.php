<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\DTOs;

final readonly class CampaignDTO
{
    public function __construct(
        public string $title,
        public string $videoUrl,
        public float $budget,
        public float $rewardPerView
    ) {}
}
