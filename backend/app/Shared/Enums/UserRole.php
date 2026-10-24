<?php

declare(strict_types=1);

namespace App\Shared\Enums;

enum UserRole: string
{
    case VIEWER = 'viewer';
    case ADVERTISER = 'advertiser';
    case ADMIN = 'admin';
}
