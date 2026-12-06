<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_educations', function (Blueprint $table) {
            $table->id();

            // Foreign key ke users.id, terindeks.
            $table->foreignId('user_id')->constrained()->onDelete('cascade');

            // Informasi pendidikan formal.
            $table->string('education_level', 100);
            $table->string('program_name', 150)->nullable();
            $table->string('institution', 150)->nullable();
            $table->string('qualification', 150)->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_educations');
    }
};
