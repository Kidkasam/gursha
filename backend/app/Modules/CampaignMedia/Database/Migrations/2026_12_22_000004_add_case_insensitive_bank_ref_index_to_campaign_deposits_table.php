<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('campaign_deposits')) {
            return;
        }

        // Preflight check: detect case-insensitive duplicate (gateway, gateway_reference) entries without mutating rows
        $grouped = [];
        DB::table('campaign_deposits')
            ->select(['id', 'gateway', 'gateway_reference'])
            ->whereNotNull('gateway_reference')
            ->orderBy('id')
            ->chunkById(200, function ($rows) use (&$grouped): void {
                foreach ($rows as $row) {
                    $canonical = strtoupper(trim((string) $row->gateway_reference));
                    if ($canonical === '') {
                        continue;
                    }
                    $key = strtolower((string) $row->gateway) . '|' . $canonical;
                    $grouped[$key]['label'] ??= strtolower((string) $row->gateway) . ':' . $canonical;
                    $grouped[$key]['ids'][] = (int) $row->id;
                }
            });

        $conflicts = array_filter($grouped, static fn (array $entry): bool => count($entry['ids']) > 1);
        if ($conflicts !== []) {
            $summary = array_map(
                static fn (array $entry): string => sprintf('%s => ids [%s]', $entry['label'], implode(', ', $entry['ids'])),
                array_slice($conflicts, 0, 10)
            );

            throw new RuntimeException(
                'Cannot create case-insensitive unique index on campaign_deposits: conflicting (gateway, gateway_reference) rows found: '
                . implode('; ', $summary)
                . '. Resolve these duplicate rows cleanly before migrating.'
            );
        }

        // Canonicalize legacy manual bank references consistently before enforcing uniqueness
        DB::table('campaign_deposits')
            ->where('gateway', 'manual_bank')
            ->whereNotNull('gateway_reference')
            ->orderBy('id')
            ->chunkById(200, function ($rows): void {
                foreach ($rows as $row) {
                    $canonical = strtoupper(trim((string) $row->gateway_reference));
                    if ($canonical !== $row->gateway_reference) {
                        DB::table('campaign_deposits')
                            ->where('id', $row->id)
                            ->update(['gateway_reference' => $canonical]);
                    }
                }
            });

        $driver = Schema::getConnection()->getDriverName();
        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement(
                'CREATE UNIQUE INDEX IF NOT EXISTS campaign_deposits_gateway_ref_ci_unique '
                . 'ON campaign_deposits (gateway, LOWER(gateway_reference)) '
                . 'WHERE gateway_reference IS NOT NULL'
            );
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('campaign_deposits')) {
            $driver = Schema::getConnection()->getDriverName();
            if (in_array($driver, ['pgsql', 'sqlite'], true)) {
                DB::statement('DROP INDEX IF EXISTS campaign_deposits_gateway_ref_ci_unique');
            }
        }
    }
};
