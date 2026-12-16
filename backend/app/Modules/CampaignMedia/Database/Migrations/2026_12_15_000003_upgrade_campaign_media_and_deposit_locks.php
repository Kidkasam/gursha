<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('campaigns', function (Blueprint $table): void {
            $table->string('media_path', 255)->nullable()->after('video_url');
            $table->decimal('refunded_amount', 12, 2)->default(0)->after('remaining_budget');
            $table->timestamp('closed_at')->nullable()->after('completed_at');
            $table->string('closure_reason', 255)->nullable()->after('closed_at');
        });

        Schema::table('campaign_deposits', function (Blueprint $table): void {
            $table->string('proof_note', 255)->nullable()->after('checkout_url');
            $table->string('admin_note', 255)->nullable()->after('proof_note');
            $table->unique(['gateway', 'gateway_reference'], 'campaign_deposits_gateway_ref_unique');
        });
    }

    public function down(): void
    {
        Schema::table('campaign_deposits', function (Blueprint $table): void {
            $table->dropUnique('campaign_deposits_gateway_ref_unique');
            $table->dropColumn(['proof_note', 'admin_note']);
        });

        Schema::table('campaigns', function (Blueprint $table): void {
            $table->dropColumn(['media_path', 'refunded_amount', 'closed_at', 'closure_reason']);
        });
    }
};
