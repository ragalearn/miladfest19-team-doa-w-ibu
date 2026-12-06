<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('education_programs', function (Blueprint $table) {
            $table->id();
            $table->string('code', 60)->unique();
            $table->string('level', 50);
            $table->string('field', 100);
            $table->string('program_name', 255);
            $table->text('description')->nullable();
            $table->string('publication_status', 20)->default('draft');
            $table->timestamps();

            $table->index('publication_status');
            $table->index('code');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('education_programs');
    }
};
