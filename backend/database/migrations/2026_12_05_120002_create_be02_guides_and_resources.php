<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('learning_resources', function (Blueprint $t) {
            $t->id();
            $t->foreignId('skill_id')->nullable()->constrained()->restrictOnDelete();
            $t->string('name');
            $t->string('type', 40);
            $t->string('provider')->nullable();
            $t->string('url', 500)->nullable();
            $t->unsignedBigInteger('source_id')->nullable(); // FK ke data_sources (BE-01) ditambahkan setelah disepakati
            $t->string('publication_status', 20)->default('draft');
            $t->timestamps();
        });

        Schema::create('skill_development_guides', function (Blueprint $t) {
            $t->id();
            $t->foreignId('skill_id')->constrained()->restrictOnDelete();
            $t->unsignedTinyInteger('target_level')->nullable();
            $t->text('objective');
            $t->text('suggested_activity')->nullable();
            $t->text('practice_task')->nullable();
            $t->text('project_case')->nullable();
            $t->unsignedSmallInteger('sequence_order')->default(1);
            $t->unsignedBigInteger('source_id')->nullable();
            $t->string('publication_status', 20)->default('draft');
            $t->timestamps();
            $t->index(['skill_id', 'sequence_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('skill_development_guides');
        Schema::dropIfExists('learning_resources');
    }
};
