<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('import_batch_sheets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('import_batch_id')->constrained('import_batches')->cascadeOnDelete();
            $table->string('sheet_name', 100);
            $table->string('entity_type', 50); // category, subcategory, group, occupation, skill, occupation_skill
            $table->string('status', 30)->default('pending'); // pending, valid, has_errors, committed
            $table->unsignedInteger('total_rows')->default(0);
            $table->unsignedInteger('valid_rows')->default(0);
            $table->unsignedInteger('error_rows')->default(0);
            $table->unsignedInteger('warning_rows')->default(0);
            $table->unsignedInteger('duplicate_rows')->default(0);
            $table->timestamps();

            $table->index('import_batch_id');
            $table->index('entity_type');
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('import_batch_sheets');
    }
};
