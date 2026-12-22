<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Mime\MimeTypes;

class CampaignMediaUploadController extends Controller
{
    private const MAX_UPLOAD_KB = 51200; // 50 MB

    /**
     * POST /api/campaigns/media
     * Store advertiser-uploaded MP4/WebM creative on private disk for signed stream delivery.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user || (! $user->isAdvertiser() && ! $user->isAdmin())) {
            return response()->json([
                'message' => 'Only advertisers or administrators can upload campaign creatives.',
            ], 403);
        }

        $validated = $request->validate([
            'video' => [
                'required',
                'file',
                'mimetypes:video/mp4,application/mp4,video/webm',
                'mimes:mp4,webm',
                'max:' . self::MAX_UPLOAD_KB,
            ],
        ]);

        /** @var UploadedFile $file */
        $file = $validated['video'];

        if (! $this->hasValidVideoMagicHeader($file->getRealPath())) {
            return response()->json([
                'message' => 'Uploaded file header does not match a valid MP4 or WebM video container.',
                'errors' => [
                    'video' => ['Uploaded file header does not match a valid MP4 or WebM video container.'],
                ],
            ], 422);
        }

        $realPath = $file->getRealPath();
        $contentMime = is_string($realPath) && $realPath !== ''
            ? MimeTypes::getDefault()->guessMimeType($realPath)
            : null;
        $contentExts = is_string($contentMime) && $contentMime !== '' && $contentMime !== 'application/octet-stream'
            ? MimeTypes::getDefault()->getExtensions($contentMime)
            : [];

        $extension = strtolower((string) ($contentExts[0] ?? ($file->guessExtension() ?: ($file->getClientOriginalExtension() ?: 'mp4'))));
        if (! in_array($extension, ['mp4', 'webm'], true)) {
            $extension = 'mp4';
        }

        $directory = 'campaign-videos/' . (int) $user->id;
        $filename = Str::uuid()->toString() . '.' . $extension;
        $disk = (string) config('filesystems.media_disk', 'local');
        $mediaPath = Storage::disk($disk)->putFileAs($directory, $file, $filename);

        if (! is_string($mediaPath) || $mediaPath === '') {
            return response()->json([
                'message' => 'Failed to persist uploaded campaign video.',
            ], 500);
        }

        return response()->json([
            'message' => 'Campaign video uploaded cleanly.',
            'data' => [
                'media_path' => $mediaPath,
                'disk' => $disk,
                'mime_type' => ($contentMime && $contentMime !== 'application/octet-stream' ? $contentMime : $file->getMimeType()) ?: ($extension === 'webm' ? 'video/webm' : 'video/mp4'),
                'size_bytes' => (int) $file->getSize(),
            ],
        ], 201);
    }

    private function hasValidVideoMagicHeader(string|false $path): bool
    {
        if (! is_string($path) || $path === '' || ! is_readable($path)) {
            return false;
        }

        $handle = fopen($path, 'rb');
        if ($handle === false) {
            return false;
        }

        try {
            $header = fread($handle, 12);
        } finally {
            fclose($handle);
        }

        if (! is_string($header) || strlen($header) < 8) {
            return false;
        }

        // MP4 ISO Base Media ('ftyp' at byte 4) or WebM/Matroska EBML header (0x1A45DFA3)
        return substr($header, 4, 4) === 'ftyp' || str_starts_with($header, "\x1A\x45\xDF\xA3");
    }
}
