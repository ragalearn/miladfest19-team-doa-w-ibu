<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('occupation_skills', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('occupation_id');
            $table->unsignedBigInteger('skill_id');
            $table->string('requirement_type', 20)->default('required');
            $table->unsignedTinyInteger('target_level')->default(1);
            $table->unsignedTinyInteger('priority')->nullable();
            $table->timestamps();

            $table->foreign('occupation_id')
                ->references('id')
                ->on('occupations')
                ->cascadeOnDelete();

            $table->foreign('skill_id')
                ->references('id')
                ->on('skills')
                ->restrictOnDelete();

            $table->unique(['occupation_id', 'skill_id']);

            $table->index('occupation_id');
            $table->index('skill_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('occupation_skills');
    }
};
