<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Commands;

use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class PruneOrphanCampaignMediaCommand extends Command
{
    protected $signature = 'campaigns:prune-orphan-media
        {--hours=24 : Minimum age in hours before unreferenced uploads are pruned}
        {--dry-run : List stale orphan files without deleting them}';

    protected $description = 'Remove orphaned uploaded campaign videos older than the retention window.';

    public function handle(): int
    {
        $hours = max(1, (int) $this->option('hours'));
        $dryRun = (bool) $this->option('dry-run');
        $cutoffTimestamp = now()->subHours($hours)->getTimestamp();

        $disk = (string) config('filesystems.media_disk', 'local');
        $storage = Storage::disk($disk);

        $referenced = [];
        Campaign::query()
            ->whereNotNull('media_path')
            ->where('media_path', '!=', '')
            ->select(['id', 'media_path'])
            ->orderBy('id')
            ->chunkById(500, static function ($campaigns) use (&$referenced): void {
                foreach ($campaigns as $campaign) {
                    $normalized = ltrim(str_replace('\\', '/', (string) $campaign->media_path), '/');
                    if ($normalized !== '') {
                        $referenced[$normalized] = true;
                    }
                }
            });

        try {
            $files = $storage->allFiles('campaign-videos');
        } catch (Throwable $e) {
            Log::warning('campaigns:prune-orphan-media failed to list storage prefix', [
                'disk' => $disk,
                'error' => $e->getMessage(),
            ]);
            $this->warn('Unable to enumerate campaign-videos storage directory.');

            return self::SUCCESS;
        }

        $deletedCount = 0;
        $candidateCount = 0;
        $failedCount = 0;

        foreach (array_chunk($files, 200) as $batch) {
            foreach ($batch as $path) {
                $normalizedPath = ltrim(str_replace('\\', '/', (string) $path), '/');
                if ($normalizedPath === '' || isset($referenced[$normalizedPath])) {
                    continue;
                }

                try {
                    $lastModified = $storage->lastModified($path);
                } catch (Throwable) {
                    $failedCount++;

                    continue;
                }

                if ($lastModified > $cutoffTimestamp) {
                    continue;
                }

                $candidateCount++;

                if ($dryRun) {
                    $this->line("[dry-run] {$path}");

                    continue;
                }

                try {
                    if ($storage->delete($path)) {
                        $deletedCount++;
                    } else {
                        $failedCount++;
                    }
                } catch (Throwable $e) {
                    $failedCount++;
                    Log::warning('campaigns:prune-orphan-media delete failed', [
                        'disk' => $disk,
                        'path' => $path,
                        'error' => $e->getMessage(),
                    ]);
                }
            }
        }

        if ($dryRun) {
            $this->info("Dry run complete: {$candidateCount} orphan video(s) eligible for pruning.");
        } else {
            $this->info("Pruned {$deletedCount} orphan campaign video(s) ({$failedCount} failed).");
        }

        return self::SUCCESS;
    }
}
