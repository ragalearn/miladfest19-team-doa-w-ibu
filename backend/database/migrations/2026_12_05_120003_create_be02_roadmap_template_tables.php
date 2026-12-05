<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('career_roadmaps', function (Blueprint $t) {
            $t->id();
            $t->foreignId('occupation_id')->constrained()->restrictOnDelete();
            $t->string('title');
            $t->text('description')->nullable();
            $t->string('publication_status', 20)->default('draft');
            $t->timestamps();
        });

        Schema::create('roadmap_stages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('roadmap_id')->constrained('career_roadmaps')->cascadeOnDelete();
            $t->unsignedSmallInteger('sequence_order');
            $t->string('title');
            $t->text('objective');
            $t->text('actions')->nullable();
            $t->unsignedSmallInteger('estimated_weeks')->nullable(); // hanya bila ada dasar jelas
            $t->unsignedBigInteger('source_id')->nullable();
            $t->unique(['roadmap_id', 'sequence_order']);
        });

        Schema::create('roadmap_stage_skills', function (Blueprint $t) {
            $t->id();
            $t->foreignId('stage_id')->constrained('roadmap_stages')->cascadeOnDelete();
            $t->foreignId('skill_id')->constrained()->restrictOnDelete();
            $t->unique(['stage_id', 'skill_id']);
        });

        Schema::create('roadmap_stage_resources', function (Blueprint $t) {
            $t->id();
            $t->foreignId('stage_id')->constrained('roadmap_stages')->cascadeOnDelete();
            $t->foreignId('resource_id')->constrained('learning_resources')->restrictOnDelete();
            $t->unique(['stage_id', 'resource_id']);
        });
    }

    public function down(): void
    {
        foreach (['roadmap_stage_resources', 'roadmap_stage_skills', 'roadmap_stages', 'career_roadmaps'] as $n) {
            Schema::dropIfExists($n);
        }
    }
};
