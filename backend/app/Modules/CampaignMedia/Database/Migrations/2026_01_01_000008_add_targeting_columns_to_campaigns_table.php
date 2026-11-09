<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('campaigns', function (Blueprint $table) {
            $table->json('target_cities')->nullable()->after('reward_per_view');
            $table->json('target_genders')->nullable()->after('target_cities');
            $table->unsignedSmallInteger('min_age')->nullable()->after('target_genders');
            $table->unsignedSmallInteger('max_age')->nullable()->after('min_age');
            $table->unsignedSmallInteger('duration_seconds')->default(30)->after('max_age');
        });
    }

    public function down(): void
    {
        Schema::table('campaigns', function (Blueprint $table) {
            $table->dropColumn(['target_cities', 'target_genders', 'min_age', 'max_age', 'duration_seconds']);
        });
    }
};
