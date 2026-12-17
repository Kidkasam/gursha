<?php

declare(strict_types=1);

namespace App\Shared\Services;

use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class CdnTokenSigner
{
    public function sign(string $videoId, int $ttlSeconds = 3600): string
    {
        $keyId = (string) config('services.cloudflare.stream_key_id');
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

    /**
     * Sign an internal HMAC-SHA256 stream token bound to a specific campaign and user.
     */
    public function signLocalStream(int $campaignId, int $userId, int $ttlSeconds = 3600): string
    {
        $payload = json_encode([
            'cid' => $campaignId,
            'uid' => $userId,
            'exp' => time() + $ttlSeconds,
            'nbf' => time() - 10,
        ], JSON_THROW_ON_ERROR);

        $encodedPayload = $this->base64UrlEncode($payload);
        $signature = hash_hmac('sha256', $encodedPayload, $this->streamSecret(), true);

        return $encodedPayload . '.' . $this->base64UrlEncode($signature);
    }

    /**
     * Verify an internal stream token and return its claims when valid for the campaign.
     *
     * @return array{cid: int, uid: int, exp: int, nbf: int}|null
     */
    public function verifyLocalStream(string $token, int $campaignId): ?array
    {
        if (! str_contains($token, '.')) {
            return null;
        }

        [$encodedPayload, $encodedSignature] = explode('.', trim($token), 2);
        if ($encodedPayload === '' || $encodedSignature === '') {
            return null;
        }

        $expectedSig = $this->base64UrlEncode(
            hash_hmac('sha256', $encodedPayload, $this->streamSecret(), true)
        );
        if (! hash_equals($expectedSig, $encodedSignature)) {
            return null;
        }

        $decodedJson = $this->base64UrlDecode($encodedPayload);
        if ($decodedJson === null) {
            return null;
        }

        $claims = json_decode($decodedJson, true);
        if (! is_array($claims)) {
            return null;
        }

        $cid = (int) ($claims['cid'] ?? 0);
        $uid = (int) ($claims['uid'] ?? 0);
        $exp = (int) ($claims['exp'] ?? 0);
        $nbf = (int) ($claims['nbf'] ?? 0);
        $now = time();

        if ($cid !== $campaignId || $uid <= 0 || $exp < $now || $nbf > $now) {
            return null;
        }

        return [
            'cid' => $cid,
            'uid' => $uid,
            'exp' => $exp,
            'nbf' => $nbf,
        ];
    }

    /**
     * Resolve the fastest direct playable video URL (direct presigned B2/S3 URL when cloud disk is
     * active to avoid PHP proxy hops & S3 HEAD latency, or signed /api/campaigns/{id}/stream on local disk).
     *
     * @return array{token: string, stream_url: string}
     */
    public function resolvePlaybackStream(
        int $campaignId,
        int $userId,
        ?string $mediaPath,
        ?string $externalVideoUrl,
        int $ttlSeconds = 3600,
        bool $strictCdnSigning = true,
        bool $preferDirectCloudUrl = true
    ): array {
        $normalizedMedia = trim((string) $mediaPath);
        if ($normalizedMedia !== '' && ! str_contains($normalizedMedia, '..')) {
            $token = $this->signLocalStream($campaignId, $userId, $ttlSeconds);
            $disk = (string) config('filesystems.media_disk', 'local');
            $storage = Storage::disk($disk);

            if ($preferDirectCloudUrl && $disk !== 'local' && $storage->providesTemporaryUrls()) {
                $directTtl = min(3600, max(60, $ttlSeconds));

                return [
                    'token' => $token,
                    'stream_url' => $storage->temporaryUrl($normalizedMedia, now()->addSeconds($directTtl)),
                ];
            }

            return [
                'token' => $token,
                'stream_url' => "/api/campaigns/{$campaignId}/stream?token=" . urlencode($token),
            ];
        }

        $videoUrl = (string) $externalVideoUrl;
        $hasSigningKey = ! empty((string) config('services.cloudflare.stream_private_key'));
        $token = ($strictCdnSigning || $hasSigningKey || ! app()->isProduction())
            ? $this->sign($videoUrl, $ttlSeconds)
            : '';

        return [
            'token' => $token,
            'stream_url' => $videoUrl,
        ];
    }

    private function streamSecret(): string
    {
        return (string) config('app.key') . '|gursha-local-media-stream';
    }

    private function base64UrlEncode(string $bytes): string
    {
        return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
    }

    private function base64UrlDecode(string $encoded): ?string
    {
        $remainder = strlen($encoded) % 4;
        if ($remainder > 0) {
            $encoded .= str_repeat('=', 4 - $remainder);
        }

        $decoded = base64_decode(strtr($encoded, '-_', '+/'), true);

        return $decoded === false ? null : $decoded;
    }
}
