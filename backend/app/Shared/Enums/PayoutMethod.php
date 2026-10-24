<?php

declare(strict_types=1);

namespace App\Shared\Enums;

enum PayoutMethod: string
{
    case TELEBIRR = 'telebirr';
    case CBE_BIRR = 'cbe_birr';
    case AIRTIME = 'airtime';
}
