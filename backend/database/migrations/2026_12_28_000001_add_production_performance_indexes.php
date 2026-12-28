<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ad_interactions', function (Blueprint $table): void {
            $table->index(['user_id', 'campaign_id', 'completed', 'quiz_passed'], 'idx_ai_user_camp_comp_quiz');
            $table->index(['user_id', 'completed', 'created_at'], 'idx_ai_user_comp_created');
            $table->index(['campaign_id', 'completed'], 'idx_ai_camp_comp');
            $table->index(['created_at'], 'idx_ai_created_at');
        });

        Schema::table('campaigns', function (Blueprint $table): void {
            $table->index(['status', 'remaining_budget', 'reward_per_view'], 'idx_camp_status_rem_reward');
            $table->index(['advertiser_id', 'status'], 'idx_camp_adv_status');
        });

        Schema::table('withdrawal_requests', function (Blueprint $table): void {
            $table->index(['method', 'account_number', 'status'], 'idx_wr_method_acct_status');
            $table->index(['user_id', 'status', 'created_at'], 'idx_wr_user_status_created');
        });

        Schema::table('wallet_ledgers', function (Blueprint $table): void {
            $table->index(['user_id', 'type'], 'idx_wl_user_type');
        });
    }

    public function down(): void
    {
        Schema::table('wallet_ledgers', function (Blueprint $table): void {
            $table->dropIndex('idx_wl_user_type');
        });

        Schema::table('withdrawal_requests', function (Blueprint $table): void {
            $table->dropIndex('idx_wr_user_status_created');
            $table->dropIndex('idx_wr_method_acct_status');
        });

        Schema::table('campaigns', function (Blueprint $table): void {
            $table->dropIndex('idx_camp_adv_status');
            $table->dropIndex('idx_camp_status_rem_reward');
        });

        Schema::table('ad_interactions', function (Blueprint $table): void {
            $table->dropIndex('idx_ai_created_at');
            $table->dropIndex('idx_ai_camp_comp');
            $table->dropIndex('idx_ai_user_comp_created');
            $table->dropIndex('idx_ai_user_camp_comp_quiz');
        });
    }
};
