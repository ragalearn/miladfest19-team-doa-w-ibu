<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('data_sources', function (Blueprint $table) {
            $table->id();
            $table->string('code', 60)->unique();
            $table->string('name', 255);
            $table->string('type', 50);
            $table->string('url', 500)->nullable();
            $table->text('description')->nullable();
            $table->string('verification_status', 20)->default('pending');
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->date('access_date')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index('verification_status');
            $table->index('type');
            $table->index('verified_by');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('data_sources');
    }
};
