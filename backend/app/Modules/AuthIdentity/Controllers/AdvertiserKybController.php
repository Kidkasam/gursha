<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Resources\UserResource;
use App\Shared\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\Mime\MimeTypes;

class AdvertiserKybController extends Controller
{
    private const MAX_DOCUMENT_KB = 5120; // 5 MB

    /**
     * POST /api/auth/advertiser/kyb
     * Allow an advertiser to submit Ethiopian TIN and business registration license for admin KYB review.
     */
    public function submit(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user || ! $user->isAdvertiser()) {
            return response()->json([
                'message' => 'Only advertiser accounts can submit business verification documents.',
            ], 403);
        }

        if ($request->has('tin_number')) {
            $normalizedTin = preg_replace('/[\s-]+/', '', trim((string) $request->input('tin_number')));
            $request->merge(['tin_number' => $normalizedTin]);
        }

        $hasExistingDocument = ! empty($user->business_license_path);

        $validated = $request->validate([
            'company_name' => ['nullable', 'string', 'min:2', 'max:120'],
            'tin_number' => [
                'required',
                'string',
                'regex:/^\d{10}$/',
                Rule::unique('users', 'tin_number')->ignore($user->id),
            ],
            'business_license' => [
                $hasExistingDocument ? 'nullable' : 'required',
                'file',
                'mimetypes:application/pdf,image/jpeg,image/png',
                'mimes:pdf,jpg,jpeg,png',
                'max:' . self::MAX_DOCUMENT_KB,
            ],
        ], [
            'tin_number.regex' => 'Ethiopian TIN must be a valid 10-digit tax identification number.',
            'tin_number.unique' => 'This Ethiopian TIN is already registered to another advertiser account.',
            'business_license.required' => 'Please upload your Ethiopian business license or commercial registration (PDF, PNG, or JPG).',
        ]);

        $disk = (string) config('filesystems.media_disk', 'local');
        $storedPath = $user->business_license_path;

        if ($request->hasFile('business_license')) {
            /** @var UploadedFile $file */
            $file = $validated['business_license'];

            if (! $this->hasValidDocumentMagicHeader($file->getRealPath())) {
                return response()->json([
                    'message' => 'Uploaded file header does not match a valid PDF, PNG, or JPEG document.',
                    'errors' => [
                        'business_license' => ['Uploaded file header does not match a valid PDF, PNG, or JPEG document.'],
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

            $extension = strtolower((string) ($contentExts[0] ?? ($file->guessExtension() ?: ($file->getClientOriginalExtension() ?: 'pdf'))));
            if (! in_array($extension, ['pdf', 'jpg', 'jpeg', 'png'], true)) {
                $extension = 'pdf';
            }

            $directory = 'kyb-documents/' . (int) $user->id;
            $filename = Str::uuid()->toString() . '.' . $extension;
            $newPath = Storage::disk($disk)->putFileAs($directory, $file, $filename);

            if (! is_string($newPath) || $newPath === '') {
                return response()->json([
                    'message' => 'Failed to store business verification document.',
                ], 500);
            }

            if ($storedPath && $storedPath !== $newPath && Storage::disk($disk)->exists($storedPath)) {
                Storage::disk($disk)->delete($storedPath);
            }

            $storedPath = $newPath;
        }

        $companyName = array_key_exists('company_name', $validated) && trim((string) $validated['company_name']) !== ''
            ? trim((string) $validated['company_name'])
            : $user->company_name;

        $user->update([
            'company_name' => $companyName,
            'tin_number' => $validated['tin_number'],
            'business_license_path' => $storedPath,
            'kyb_status' => 'pending',
            'kyb_submitted_at' => now(),
            'advertiser_verified_at' => null,
            'kyb_rejection_reason' => null,
        ]);

        AuditLogger::record(
            action: 'ADVERTISER_KYB_SUBMITTED',
            targetType: User::class,
            targetId: $user->id,
            payload: [
                'company_name' => $companyName,
                'tin_number' => $validated['tin_number'],
                'has_document' => ! empty($storedPath),
            ],
            request: $request
        );

        return response()->json([
            'message' => 'Business verification submitted. Our operations team will review your TIN and trade license shortly.',
            'data' => new UserResource($user->fresh()),
        ], 200);
    }

    /**
     * GET /api/auth/advertiser/kyb/{id}/document
     * Stream an advertiser's private business license document to the owning advertiser or an admin.
     */
    public function showDocument(Request $request, int $id): Response
    {
        $actor = $request->user();

        if (! $actor || (! $actor->isAdmin() && (int) $actor->id !== $id)) {
            return response()->json([
                'message' => 'Unauthorized to access this business verification document.',
            ], 403);
        }

        $target = User::findOrFail($id);
        $path = (string) ($target->business_license_path ?? '');
        $disk = (string) config('filesystems.media_disk', 'local');
        $storage = Storage::disk($disk);

        if ($path === '' || str_contains($path, '..') || ! $storage->exists($path)) {
            return response()->json([
                'message' => 'Business verification document not found.',
            ], 404);
        }

        $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $mimeType = match ($ext) {
            'pdf' => 'application/pdf',
            'png' => 'image/png',
            'jpg', 'jpeg' => 'image/jpeg',
            default => 'application/octet-stream',
        };

        $downloadName = "gursha-kyb-{$target->id}." . ($ext !== '' ? $ext : 'pdf');

        return new StreamedResponse(function () use ($storage, $path): void {
            $stream = $storage->readStream($path);
            if (! is_resource($stream)) {
                return;
            }

            try {
                while (! feof($stream)) {
                    $chunk = fread($stream, 65536);
                    if ($chunk === false || $chunk === '') {
                        break;
                    }
                    echo $chunk;
                }
            } finally {
                fclose($stream);
            }
        }, 200, [
            'Content-Type' => $mimeType,
            'Content-Disposition' => "inline; filename=\"{$downloadName}\"",
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function hasValidDocumentMagicHeader(string|false $path): bool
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

        if (! is_string($header) || strlen($header) < 4) {
            return false;
        }

        if (str_starts_with($header, '%PDF-')) {
            return true;
        }

        if (strlen($header) >= 8 && str_starts_with($header, "\x89PNG\r\n\x1a\n")) {
            return true;
        }

        if (substr($header, 0, 3) === "\xFF\xD8\xFF") {
            return true;
        }

        return false;
    }
}
