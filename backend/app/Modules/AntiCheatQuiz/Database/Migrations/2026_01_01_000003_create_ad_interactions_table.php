<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ad_interactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable();
            $table->foreignId('campaign_id')->nullable();
            $table->decimal('watched_seconds', 8, 2)->default(0);
            $table->boolean('completed')->default(false);
            $table->boolean('quiz_passed')->default(false);
            $table->json('telemetry_flags')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ad_interactions');
    }
};
