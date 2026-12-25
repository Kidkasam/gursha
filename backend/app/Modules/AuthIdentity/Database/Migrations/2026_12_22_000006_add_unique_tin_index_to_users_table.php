<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('users') || ! Schema::hasColumn('users', 'tin_number')) {
            return;
        }

        // Preflight check: detect normalized TIN conflicts before mutating rows or creating unique index
        $groupedTins = [];
        DB::table('users')
            ->select(['id', 'tin_number'])
            ->whereNotNull('tin_number')
            ->orderBy('id')
            ->chunkById(200, function ($rows) use (&$groupedTins): void {
                foreach ($rows as $row) {
                    $normalized = (string) preg_replace('/[\s-]+/', '', strtoupper(trim((string) $row->tin_number)));
                    if ($normalized === '') {
                        continue;
                    }
                    $groupedTins[$normalized][] = (int) $row->id;
                }
            });

        $conflicts = array_filter($groupedTins, static fn (array $ids): bool => count($ids) > 1);
        if ($conflicts !== []) {
            $summary = [];
            foreach (array_slice($conflicts, 0, 10, true) as $tin => $ids) {
                $summary[] = sprintf('tin %s => user ids [%s]', (string) $tin, implode(', ', $ids));
            }

            throw new RuntimeException(
                'Cannot add unique index on users.tin_number: conflicting normalized TIN values exist: '
                . implode('; ', $summary)
                . '. Resolve these duplicate advertiser TIN records before migrating.'
            );
        }

        // Normalize empty TIN strings to NULL and normalize separators so multiple NULLs do not trip unique indexes
        DB::table('users')
            ->select(['id', 'tin_number'])
            ->whereNotNull('tin_number')
            ->orderBy('id')
            ->chunkById(200, function ($rows): void {
                foreach ($rows as $row) {
                    $normalized = (string) preg_replace('/[\s-]+/', '', strtoupper(trim((string) $row->tin_number)));
                    if ($normalized === '') {
                        DB::table('users')->where('id', $row->id)->update(['tin_number' => null]);
                    } elseif ($normalized !== $row->tin_number) {
                        DB::table('users')->where('id', $row->id)->update(['tin_number' => $normalized]);
                    }
                }
            });

        Schema::table('users', function (Blueprint $table) {
            try {
                $table->dropIndex('users_tin_number_index');
            } catch (Throwable) {
                // Index may not exist in all environments
            }

            $table->unique('tin_number', 'users_tin_number_unique');
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('users') && Schema::hasColumn('users', 'tin_number')) {
            Schema::table('users', function (Blueprint $table) {
                try {
                    $table->dropUnique('users_tin_number_unique');
                } catch (Throwable) {
                    // Ignore if already dropped
                }

                $table->index('tin_number', 'users_tin_number_index');
            });
        }
    }
};
