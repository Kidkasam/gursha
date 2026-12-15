<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('withdrawal_requests', function (Blueprint $table): void {
            $table->string('batch_reference', 64)->nullable()->after('gateway_reference')->index();
            $table->string('settlement_note', 255)->nullable()->after('failure_reason');
        });
    }

    public function down(): void
    {
        Schema::table('withdrawal_requests', function (Blueprint $table): void {
            $table->dropIndex(['batch_reference']);
            $table->dropColumn(['batch_reference', 'settlement_note']);
        });
    }
};
