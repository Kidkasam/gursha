<?php

declare(strict_types=1);

namespace App\Shared\Services;

class CdnTokenSigner
{
    public function sign(string $url, int $ttlSeconds = 3600): string
    {
        // TODO: Sign Cloudflare CDN media token
        return '';
    }
}
