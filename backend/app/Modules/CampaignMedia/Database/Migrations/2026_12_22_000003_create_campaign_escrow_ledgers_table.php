<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_escrow_ledgers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->foreignId('advertiser_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('campaign_deposit_id')->nullable()->constrained('campaign_deposits')->nullOnDelete();
            $table->string('type', 32); // deposit, refund, hold_for_manual_refund
            $table->decimal('amount', 12, 2);
            $table->string('currency', 8)->default('ETB');
            $table->string('reference', 128)->unique();
            $table->string('description', 500)->nullable();
            $table->timestamps();

            $table->index(['campaign_id', 'type']);
            $table->index(['advertiser_id', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_escrow_ledgers');
    }
};
