<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('phone')->unique();
            $table->string('password');
            $table->timestamp('phone_verified_at')->nullable();
            $table->string('role')->default('viewer');
            $table->string('company_name')->nullable();
            $table->enum('gender', ['male', 'female'])->nullable();
            $table->enum('age_bracket', ['18-24', '25-34', '35-44', '45+'])->nullable();
            $table->string('city')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
