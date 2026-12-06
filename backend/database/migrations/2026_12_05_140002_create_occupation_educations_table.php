<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('occupation_educations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('occupation_id');
            $table->unsignedBigInteger('education_program_id');
            $table->string('relationship_type', 20);
            $table->boolean('is_mandatory')->default(false);
            $table->text('rationale')->nullable();
            $table->unsignedBigInteger('source_id')->nullable();
            $table->timestamps();

            $table->foreign('occupation_id')
                ->references('id')
                ->on('occupations')
                ->cascadeOnDelete();

            $table->foreign('education_program_id')
                ->references('id')
                ->on('education_programs')
                ->restrictOnDelete();

            $table->foreign('source_id')
                ->references('id')
                ->on('data_sources')
                ->nullOnDelete();

            $table->unique(['occupation_id', 'education_program_id']);

            $table->index('occupation_id');
            $table->index('education_program_id');
            $table->index('relationship_type');
            $table->index('source_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('occupation_educations');
    }
};
