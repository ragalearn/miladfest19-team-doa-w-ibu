<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('import_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('uploaded_by')->constrained('users');
            $table->string('original_filename', 255);
            $table->string('storage_path', 500);
            $table->string('storage_disk', 50)->default('local');
            $table->unsignedBigInteger('file_size');
            $table->string('file_hash', 64)->unique(); // SHA-256
            $table->string('template_version', 20)->default('V3');
            $table->string('import_mode', 20)->default('create_only');
            $table->string('status', 30)->default('uploaded'); // uploaded, validating, validated, committed, failed
            $table->unsignedInteger('sheet_count')->default(0);
            $table->unsignedInteger('total_rows')->default(0);
            $table->unsignedInteger('valid_rows')->default(0);
            $table->unsignedInteger('error_rows')->default(0);
            $table->unsignedInteger('warning_rows')->default(0);
            $table->unsignedInteger('duplicate_rows')->default(0);
            $table->json('validation_summary')->nullable();
            $table->timestamp('uploaded_at')->useCurrent();
            $table->timestamp('validated_at')->nullable();
            $table->timestamp('committed_at')->nullable();
            $table->timestamps();

            $table->index('uploaded_by');
            $table->index('status');
            $table->index('file_hash');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('import_batches');
    }
};
