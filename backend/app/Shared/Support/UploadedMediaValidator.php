<?php

declare(strict_types=1);

namespace App\Shared\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\Mime\MimeTypes;
use Throwable;

final class UploadedMediaValidator
{
    public static function hasValidVideoMagicHeader(string|false $path): bool
    {
        $header = self::readHeaderBytes($path, 12);
        if ($header === null || strlen($header) < 8) {
            return false;
        }

        // MP4 ISO Base Media ('ftyp' at byte 4) or WebM/Matroska EBML header (0x1A45DFA3)
        return substr($header, 4, 4) === 'ftyp' || str_starts_with($header, "\x1A\x45\xDF\xA3");
    }

    public static function hasValidDocumentMagicHeader(string|false $path): bool
    {
        $header = self::readHeaderBytes($path, 12);
        if ($header === null || strlen($header) < 4) {
            return false;
        }

        if (str_starts_with($header, '%PDF-')) {
            return true;
        }

        if (strlen($header) >= 8 && str_starts_with($header, "\x89PNG\r\n\x1a\n")) {
            return true;
        }

        return substr($header, 0, 3) === "\xFF\xD8\xFF";
    }

    /**
     * Resolve content-derived extension and MIME type without trusting spoofed filenames.
     *
     * @param  list<string>  $allowedExtensions
     * @return array{extension: string, mime: string}
     */
    public static function resolveExtension(UploadedFile $file, array $allowedExtensions, string $fallbackExtension): array
    {
        $realPath = $file->getRealPath();
        $contentMime = is_string($realPath) && $realPath !== ''
            ? MimeTypes::getDefault()->guessMimeType($realPath)
            : null;
        $contentExts = is_string($contentMime) && $contentMime !== '' && $contentMime !== 'application/octet-stream'
            ? MimeTypes::getDefault()->getExtensions($contentMime)
            : [];

        $extension = strtolower((string) ($contentExts[0] ?? ($file->guessExtension() ?: ($file->getClientOriginalExtension() ?: $fallbackExtension))));
        if (! in_array($extension, $allowedExtensions, true)) {
            $extension = $fallbackExtension;
        }

        $resolvedMime = ($contentMime && $contentMime !== 'application/octet-stream'
            ? $contentMime
            : $file->getMimeType()) ?: match ($extension) {
                'webm' => 'video/webm',
                'mp4' => 'video/mp4',
                'pdf' => 'application/pdf',
                'png' => 'image/png',
                'jpg', 'jpeg' => 'image/jpeg',
                default => 'application/octet-stream',
            };

        return [
            'extension' => $extension,
            'mime' => $resolvedMime,
        ];
    }

    public static function storePrivateFile(
        UploadedFile $file,
        string $disk,
        string $directory,
        string $filename
    ): string {
        if (function_exists('set_time_limit')) {
            @set_time_limit(120);
        }

        try {
            $storedPath = Storage::disk($disk)->putFileAs($directory, $file, $filename);
        } catch (Throwable $e) {
            throw new RuntimeException('Storage write failed: ' . $e->getMessage(), 0, $e);
        }

        if (! is_string($storedPath) || $storedPath === '') {
            throw new RuntimeException("Storage disk [{$disk}] failed to persist uploaded file.");
        }

        return $storedPath;
    }

    private static function readHeaderBytes(string|false $path, int $length): ?string
    {
        if (! is_string($path) || $path === '' || ! is_readable($path)) {
            return null;
        }

        $handle = fopen($path, 'rb');
        if ($handle === false) {
            return null;
        }

        try {
            $header = fread($handle, $length);
        } finally {
            fclose($handle);
        }

        return is_string($header) ? $header : null;
    }
}
