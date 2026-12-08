<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analytics_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->nullable()->constrained('campaigns')->cascadeOnDelete();

            // Performance Volume
            $table->unsignedInteger('total_views')->default(0);
            $table->unsignedInteger('completed_views')->default(0);
            $table->unsignedInteger('quiz_passed_count')->default(0);

            // Attention & Sentiment Rates
            $table->decimal('brand_recall_rate', 5, 2)->default(0);
            $table->decimal('attention_score', 5, 2)->default(0);
            $table->unsignedInteger('blocked_attempts_count')->default(0);
            $table->json('sentiment_summary')->nullable();
            $table->json('demographics_summary')->nullable();

            // Platform Financial Health (when campaign_id is null)
            $table->json('financial_metrics')->nullable();

            $table->timestamps();

            $table->index(['campaign_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analytics_reports');
    }
};
