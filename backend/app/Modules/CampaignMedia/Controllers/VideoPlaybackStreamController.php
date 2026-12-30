<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Services\CdnTokenSigner;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class VideoPlaybackStreamController extends Controller
{
    /**
     * GET /api/campaigns/{id}/stream?token=...
     * Streams private campaign media with HMAC token verification and HTTP Byte-Range support.
     */
    public function stream(Request $request, int $id, CdnTokenSigner $signer): Response
    {
        $token = trim((string) $request->query('token', ''));
        $claims = $token !== '' ? $signer->verifyLocalStream($token, $id) : null;
        if ($claims === null) {
            return response()->json([
                'message' => 'Missing or invalid playback stream token.',
            ], 403);
        }

        $campaign = Campaign::findOrFail($id);
        $tokenUser = User::find($claims['uid']);

        if (! $tokenUser || $tokenUser->isSuspended()) {
            return response()->json([
                'message' => 'Playback stream access revoked.',
            ], 403);
        }

        $isOwnerOrAdmin = $tokenUser->isAdmin() || (int) $campaign->advertiser_id === (int) $tokenUser->id;
        if (! $isOwnerOrAdmin && $campaign->status !== CampaignStatus::ACTIVE) {
            return response()->json([
                'message' => 'Campaign playback stream is no longer active.',
            ], 403);
        }

        $mediaPath = (string) ($campaign->media_path ?? '');
        $disk = (string) config('filesystems.media_disk', 'local');
        $storage = Storage::disk($disk);

        if ($mediaPath === '' || str_contains($mediaPath, '..')) {
            return response()->json([
                'message' => 'Campaign media stream not found.',
            ], 404);
        }

        // Redirect directly to cloud object storage presigned URL without blocking on a remote HEAD exists() call.
        if ($disk !== 'local' && $storage->providesTemporaryUrls()) {
            return redirect()->away($storage->temporaryUrl($mediaPath, now()->addMinutes(10)));
        }

        if (! $storage->exists($mediaPath)) {
            return response()->json([
                'message' => 'Campaign media stream not found.',
            ], 404);
        }

        $fullPath = $storage->path($mediaPath);
        $size = (int) $storage->size($mediaPath);
        $mime = str_ends_with(strtolower($mediaPath), '.webm') ? 'video/webm' : 'video/mp4';

        $start = 0;
        $end = max(0, $size - 1);
        $status = 200;

        $rangeHeader = $request->header('Range');
        if (is_string($rangeHeader) && preg_match('/bytes=(\d*)-(\d*)/i', $rangeHeader, $matches) === 1) {
            $rawStart = $matches[1];
            $rawEnd = $matches[2];

            if ($rawStart === '' && $rawEnd === '') {
                return response('', 416, [
                    'Content-Range' => "bytes */{$size}",
                    'Accept-Ranges' => 'bytes',
                ]);
            }

            if ($rawStart === '' && $rawEnd !== '') {
                $suffixLength = (int) $rawEnd;
                $start = max(0, $size - $suffixLength);
                $end = max(0, $size - 1);
            } else {
                $start = (int) $rawStart;
                $end = $rawEnd !== '' ? min((int) $rawEnd, max(0, $size - 1)) : max(0, $size - 1);
            }

            if ($size === 0 || $start > $end || $start >= $size) {
                return response('', 416, [
                    'Content-Range' => "bytes */{$size}",
                    'Accept-Ranges' => 'bytes',
                ]);
            }

            $status = 206;
        }

        $length = $size > 0 ? ($end - $start + 1) : 0;

        $headers = [
            'Content-Type' => $mime,
            'Content-Length' => (string) $length,
            'Accept-Ranges' => 'bytes',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ];

        if ($status === 206) {
            $headers['Content-Range'] = "bytes {$start}-{$end}/{$size}";
        }

        return new StreamedResponse(function () use ($fullPath, $start, $length): void {
            if ($length <= 0) {
                return;
            }

            $handle = fopen($fullPath, 'rb');
            if ($handle === false) {
                return;
            }

            try {
                if ($start > 0) {
                    fseek($handle, $start);
                }

                $remaining = $length;
                while ($remaining > 0 && ! feof($handle)) {
                    $chunkSize = min(65536, $remaining);
                    $buffer = fread($handle, $chunkSize);
                    if ($buffer === false || $buffer === '') {
                        break;
                    }
                    echo $buffer;
                    $remaining -= strlen($buffer);
                }
            } finally {
                fclose($handle);
            }
        }, $status, $headers);
    }
}
