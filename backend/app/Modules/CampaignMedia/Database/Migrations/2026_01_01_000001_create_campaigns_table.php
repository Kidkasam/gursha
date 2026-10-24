<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('advertiser_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->string('video_url');
            $table->decimal('budget', 12, 2)->default(0);
            $table->decimal('remaining_budget', 12, 2)->default(0);
            $table->decimal('reward_per_view', 8, 2)->default(0);
            $table->enum('status', ['draft', 'active', 'paused', 'completed', 'depleted'])->default('draft');
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaigns');
    }
};
