<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Shared\Support\UploadedMediaValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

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

        $rawFile = $request->file('video');
        if ($rawFile instanceof UploadedFile && ! $rawFile->isValid()) {
            $errCode = $rawFile->getError();
            if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
                $phpLimit = ini_get('upload_max_filesize') ?: '40M';

                return response()->json([
                    'message' => "Uploaded video exceeds the server limit ({$phpLimit}). Please compress the video or use an HTTPS stream URL.",
                    'errors' => [
                        'video' => ["Uploaded video exceeds the server limit ({$phpLimit})."],
                    ],
                ], 413);
            }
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

        if (! UploadedMediaValidator::hasValidVideoMagicHeader($file->getRealPath())) {
            return response()->json([
                'message' => 'Uploaded file header does not match a valid MP4 or WebM video container.',
                'errors' => [
                    'video' => ['Uploaded file header does not match a valid MP4 or WebM video container.'],
                ],
            ], 422);
        }

        ['extension' => $extension, 'mime' => $resolvedMime] = UploadedMediaValidator::resolveExtension(
            $file,
            ['mp4', 'webm'],
            'mp4'
        );

        $directory = 'campaign-videos/' . (int) $user->id;
        $filename = Str::uuid()->toString() . '.' . $extension;
        $disk = (string) config('filesystems.media_disk', 'local');

        try {
            $mediaPath = UploadedMediaValidator::storePrivateFile($file, $disk, $directory, $filename);
        } catch (Throwable $e) {
            Log::error('Campaign video storage upload failed', [
                'user_id' => $user->id,
                'disk' => $disk,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Video storage could not complete the upload. Please retry or use an HTTPS Stream URL.',
            ], 500);
        }

        return response()->json([
            'message' => 'Campaign video uploaded cleanly.',
            'data' => [
                'media_path' => $mediaPath,
                'disk' => $disk,
                'mime_type' => $resolvedMime,
                'size_bytes' => (int) $file->getSize(),
            ],
        ], 201);
    }
}
