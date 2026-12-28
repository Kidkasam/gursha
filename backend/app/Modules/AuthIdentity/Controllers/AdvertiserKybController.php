<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Resources\UserResource;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\UploadedMediaValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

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

        $rawFile = $request->file('business_license');
        if ($rawFile instanceof UploadedFile && ! $rawFile->isValid()) {
            $errCode = $rawFile->getError();
            if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
                return response()->json([
                    'message' => 'Business license file exceeds the 5 MB upload limit.',
                    'errors' => [
                        'business_license' => ['Business license file exceeds the 5 MB upload limit.'],
                    ],
                ], 422);
            }
        }

        $hasExistingDocument = ! empty($user->business_license_path);
        $hasExistingCompany = trim((string) $user->company_name) !== '';

        $validated = $request->validate([
            'company_name' => [
                Rule::requiredIf(fn (): bool => ! $hasExistingCompany),
                'nullable',
                'string',
                'min:2',
                'max:120',
            ],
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
            'company_name.required' => 'Please enter your registered company or trade name.',
            'tin_number.regex' => 'Ethiopian TIN must be a valid 10-digit tax identification number.',
            'tin_number.unique' => 'This Ethiopian TIN is already registered to another advertiser account.',
            'business_license.required' => 'Please upload your Ethiopian business license or commercial registration (PDF, PNG, or JPG).',
        ]);

        $disk = (string) config('filesystems.media_disk', 'local');
        $previousPath = $user->business_license_path;
        $storedPath = $previousPath;
        $newPath = null;

        if ($request->hasFile('business_license')) {
            /** @var UploadedFile $file */
            $file = $validated['business_license'];

            if (! UploadedMediaValidator::hasValidDocumentMagicHeader($file->getRealPath())) {
                return response()->json([
                    'message' => 'Uploaded file header does not match a valid PDF, PNG, or JPEG document.',
                    'errors' => [
                        'business_license' => ['Uploaded file header does not match a valid PDF, PNG, or JPEG document.'],
                    ],
                ], 422);
            }

            ['extension' => $extension] = UploadedMediaValidator::resolveExtension(
                $file,
                ['pdf', 'jpg', 'jpeg', 'png'],
                'pdf'
            );

            $directory = 'kyb-documents/' . (int) $user->id;
            $filename = Str::uuid()->toString() . '.' . $extension;

            try {
                $newPath = UploadedMediaValidator::storePrivateFile($file, $disk, $directory, $filename);
            } catch (Throwable $e) {
                Log::error('Advertiser KYB license upload failed', [
                    'user_id' => $user->id,
                    'disk' => $disk,
                    'error' => $e->getMessage(),
                ]);

                return response()->json([
                    'message' => 'Failed to store business verification document. Please retry shortly.',
                ], 500);
            }

            $storedPath = $newPath;
        }

        $companyName = array_key_exists('company_name', $validated) && trim((string) $validated['company_name']) !== ''
            ? trim((string) $validated['company_name'])
            : $user->company_name;

        try {
            $user->forceFill([
                'company_name' => $companyName,
                'tin_number' => $validated['tin_number'],
                'business_license_path' => $storedPath,
                'kyb_status' => 'pending',
                'kyb_submitted_at' => now(),
                'advertiser_verified_at' => null,
                'kyb_rejection_reason' => null,
            ])->save();
        } catch (Throwable $e) {
            if ($newPath !== null) {
                try {
                    if (Storage::disk($disk)->exists($newPath)) {
                        Storage::disk($disk)->delete($newPath);
                    }
                } catch (Throwable) {
                    // Best-effort cleanup of newly uploaded orphan document.
                }
            }

            throw $e;
        }

        if ($newPath !== null && $previousPath && $previousPath !== $newPath) {
            try {
                if (Storage::disk($disk)->exists($previousPath)) {
                    Storage::disk($disk)->delete($previousPath);
                }
            } catch (Throwable) {
                // Preserve fresh record even if cleaning superseded object fails.
            }
        }

        Cache::forget('admin:users:summary');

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

        $exists = false;
        if ($path !== '' && ! str_contains($path, '..')) {
            try {
                $exists = $storage->exists($path);
            } catch (Throwable) {
                $exists = false;
            }
        }

        if (! $exists) {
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

        AuditLogger::record(
            action: 'ADVERTISER_KYB_DOCUMENT_VIEWED',
            targetType: User::class,
            targetId: $target->id,
            payload: [
                'owner_id' => $target->id,
                'viewed_by_admin' => $actor->isAdmin() && (int) $actor->id !== (int) $target->id,
            ],
            request: $request
        );

        return new StreamedResponse(function () use ($storage, $path): void {
            try {
                $stream = $storage->readStream($path);
            } catch (Throwable) {
                return;
            }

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
}
