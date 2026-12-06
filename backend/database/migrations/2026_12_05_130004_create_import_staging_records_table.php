<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('import_staging_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('import_batch_id')->constrained('import_batches')->cascadeOnDelete();
            $table->string('sheet_name', 100);
            $table->unsignedInteger('row_number');
            $table->string('entity_type', 50);
            $table->string('unique_key', 255)->nullable(); // e.g. category code, occupation slug
            $table->longText('validated_payload')->nullable(); // JSON
            $table->string('validation_state', 30)->default('pending'); // pending, valid, invalid
            $table->timestamps();

            $table->index('import_batch_id');
            $table->index('sheet_name');
            $table->index('entity_type');
            $table->index('unique_key');
            $table->index('validation_state');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('import_staging_records');
    }
};
