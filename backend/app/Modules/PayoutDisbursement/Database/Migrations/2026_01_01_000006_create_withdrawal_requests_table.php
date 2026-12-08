<?php

declare(strict_types=1);

use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('withdrawal_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('reference')->unique(); 
            $table->decimal('amount', 12, 2);
            $table->string('method'); 
            $table->string('account_number');
            $table->string('status')->default(WithdrawalStatus::PENDING->value);
            $table->string('gateway_reference')->nullable(); 
            $table->string('failure_reason')->nullable();   
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

         
            $table->index(['status', 'created_at']);
            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('withdrawal_requests');
    }
};