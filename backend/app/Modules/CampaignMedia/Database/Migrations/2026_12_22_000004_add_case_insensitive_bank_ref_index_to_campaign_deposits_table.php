<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Canonicalize legacy manual bank references consistently before enforcing uniqueness
        if (Schema::hasTable('campaign_deposits')) {
            DB::table('campaign_deposits')
                ->where('gateway', 'manual_bank')
                ->whereNotNull('gateway_reference')
                ->orderBy('id')
                ->chunkById(200, function ($rows): void {
                    foreach ($rows as $row) {
                        $canonical = strtoupper(trim((string) $row->gateway_reference));
                        if ($canonical !== $row->gateway_reference) {
                            $duplicateExists = DB::table('campaign_deposits')
                                ->where('gateway', 'manual_bank')
                                ->whereRaw('LOWER(gateway_reference) = ?', [strtolower($canonical)])
                                ->where('id', '!=', $row->id)
                                ->exists();

                            if (! $duplicateExists) {
                                DB::table('campaign_deposits')
                                    ->where('id', $row->id)
                                    ->update(['gateway_reference' => $canonical]);
                            }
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
