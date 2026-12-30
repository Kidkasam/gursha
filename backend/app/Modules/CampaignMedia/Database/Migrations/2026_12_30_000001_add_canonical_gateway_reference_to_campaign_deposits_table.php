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
        if (! Schema::hasTable('campaign_deposits')) {
            return;
        }

        // Preflight check: detect duplicate canonical alphanumeric references for manual_bank without mutating rows.
        $grouped = [];
        DB::table('campaign_deposits')
            ->select(['id', 'gateway_reference'])
            ->where('gateway', 'manual_bank')
            ->whereNotNull('gateway_reference')
            ->orderBy('id')
            ->chunkById(200, function ($rows) use (&$grouped): void {
                foreach ($rows as $row) {
                    $canonical = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', (string) $row->gateway_reference));
                    if ($canonical === '') {
                        continue;
                    }
                    $grouped[$canonical][] = (int) $row->id;
                }
            });

        $conflicts = array_filter($grouped, static fn (array $ids): bool => count($ids) > 1);
        if ($conflicts !== []) {
            $summary = [];
            foreach (array_slice($conflicts, 0, 10, true) as $canonical => $ids) {
                $summary[] = sprintf('manual_bank:%s => ids [%s]', $canonical, implode(', ', $ids));
            }

            throw new RuntimeException(
                'Cannot create canonical_gateway_reference unique index on campaign_deposits: conflicting manual_bank rows found: '
                . implode('; ', $summary)
                . '. Resolve these duplicate rows cleanly before migrating.'
            );
        }

        if (! Schema::hasColumn('campaign_deposits', 'canonical_gateway_reference')) {
            Schema::table('campaign_deposits', function (Blueprint $table): void {
                $table->string('canonical_gateway_reference', 64)
                    ->nullable()
                    ->after('gateway_reference');
            });
        }

        DB::table('campaign_deposits')
            ->select(['id', 'gateway_reference'])
            ->where('gateway', 'manual_bank')
            ->whereNotNull('gateway_reference')
            ->orderBy('id')
            ->chunkById(200, function ($rows): void {
                foreach ($rows as $row) {
                    $canonical = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', (string) $row->gateway_reference));
                    DB::table('campaign_deposits')
                        ->where('id', $row->id)
                        ->update(['canonical_gateway_reference' => $canonical !== '' ? $canonical : null]);
                }
            });

        $driver = Schema::getConnection()->getDriverName();
        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement(
                'CREATE UNIQUE INDEX IF NOT EXISTS campaign_deposits_manual_bank_canonical_ref_unique '
                . 'ON campaign_deposits (canonical_gateway_reference) '
                . "WHERE gateway = 'manual_bank' AND canonical_gateway_reference IS NOT NULL"
            );
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('campaign_deposits')) {
            return;
        }

        $driver = Schema::getConnection()->getDriverName();
        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement('DROP INDEX IF EXISTS campaign_deposits_manual_bank_canonical_ref_unique');
        }

        if (Schema::hasColumn('campaign_deposits', 'canonical_gateway_reference')) {
            Schema::table('campaign_deposits', function (Blueprint $table): void {
                $table->dropColumn('canonical_gateway_reference');
            });
        }
    }
};
