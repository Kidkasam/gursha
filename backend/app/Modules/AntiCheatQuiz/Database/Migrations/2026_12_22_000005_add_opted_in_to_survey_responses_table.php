<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('survey_responses', function (Blueprint $table) {
            if (! Schema::hasColumn('survey_responses', 'opted_in')) {
                $table->boolean('opted_in')->default(false)->after('sentiment_choice');
                $table->index(['campaign_id', 'opted_in'], 'survey_responses_campaign_opted_in_idx');
            }
        });
    }

    public function down(): void
    {
        Schema::table('survey_responses', function (Blueprint $table) {
            if (Schema::hasColumn('survey_responses', 'opted_in')) {
                $table->dropIndex('survey_responses_campaign_opted_in_idx');
                $table->dropColumn('opted_in');
            }
        });
    }
};
