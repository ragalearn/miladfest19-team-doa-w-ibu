<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('import_validation_errors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('import_batch_id')->constrained('import_batches')->cascadeOnDelete();
            $table->string('sheet_name', 100);
            $table->unsignedInteger('row_number');
            $table->string('column_name', 100)->nullable();
            $table->string('error_code', 50);
            $table->string('severity', 20); // critical, warning, info
            $table->text('message');
            $table->timestamps();

            $table->index('import_batch_id');
            $table->index('sheet_name');
            $table->index('error_code');
            $table->index('severity');
            $table->index('row_number');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('import_validation_errors');
    }
};
