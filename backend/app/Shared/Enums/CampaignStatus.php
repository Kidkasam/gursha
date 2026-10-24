<?php

declare(strict_types=1);

namespace App\Shared\Enums;

enum CampaignStatus: string
{
    case DRAFT = 'draft';
    case ACTIVE = 'active';
    case PAUSED = 'paused';
    case COMPLETED = 'completed';
    case DEPLETED = 'depleted';
}
