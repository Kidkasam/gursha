<?php

declare(strict_types=1);

namespace App\Shared\Services;

use Firebase\JWT\JWT;
use RuntimeException;

class CdnTokenSigner
{
    public function sign(string $videoId, int $ttlSeconds = 3600): string
    {
        $keyId      = (string) config('services.cloudflare.stream_key_id');
        $privateKey = (string) config('services.cloudflare.stream_private_key');

        if (empty($privateKey)) {
            if (app()->isProduction()) {
                throw new RuntimeException('CLOUDFLARE_STREAM_PRIVATE_KEY must be configured in production.');
            }

            return 'dev-mock-token';
        }

        $payload = [
            'sub' => $videoId,
            'kid' => $keyId,
            'exp' => time() + $ttlSeconds,
            'nbf' => time() - 10,
        ];

        return JWT::encode($payload, $privateKey, 'RS256');
    }
}
