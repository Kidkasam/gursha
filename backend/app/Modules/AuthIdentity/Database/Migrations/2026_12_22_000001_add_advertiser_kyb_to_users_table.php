<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('tin_number', 32)->nullable()->after('company_name');
            $table->string('business_license_path', 255)->nullable()->after('tin_number');
            $table->string('kyb_status', 24)->default('unverified')->after('business_license_path');
            $table->timestamp('kyb_submitted_at')->nullable()->after('kyb_status');
            $table->timestamp('advertiser_verified_at')->nullable()->after('kyb_submitted_at');
            $table->string('kyb_rejection_reason', 255)->nullable()->after('advertiser_verified_at');

            $table->index('tin_number', 'users_tin_number_index');
            $table->index('kyb_status', 'users_kyb_status_index');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex('users_tin_number_index');
            $table->dropIndex('users_kyb_status_index');
            $table->dropColumn([
                'tin_number',
                'business_license_path',
                'kyb_status',
                'kyb_submitted_at',
                'advertiser_verified_at',
                'kyb_rejection_reason',
            ]);
        });
    }
};
