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
        if (Schema::hasTable('users') && Schema::hasColumn('users', 'tin_number')) {
            // Normalize empty TIN strings to NULL so multiple NULLs do not trip unique indexes
            DB::table('users')
                ->whereNotNull('tin_number')
                ->orderBy('id')
                ->chunkById(200, function ($rows): void {
                    foreach ($rows as $row) {
                        $trimmed = strtoupper(trim((string) $row->tin_number));
                        if ($trimmed === '') {
                            DB::table('users')->where('id', $row->id)->update(['tin_number' => null]);
                        } elseif ($trimmed !== $row->tin_number) {
                            DB::table('users')->where('id', $row->id)->update(['tin_number' => $trimmed]);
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
