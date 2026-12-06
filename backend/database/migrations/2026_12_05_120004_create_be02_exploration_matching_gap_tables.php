<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('career_exploration_sessions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->json('filters_snapshot');
            $t->timestamp('created_at')->useCurrent();
        });

        Schema::create('career_exploration_results', function (Blueprint $t) {
            $t->id();
            $t->foreignId('session_id')->constrained('career_exploration_sessions')->cascadeOnDelete();
            $t->foreignId('occupation_id')->constrained()->restrictOnDelete();
            $t->unsignedSmallInteger('rank_order');
            $t->unique(['session_id', 'occupation_id']);
            $t->index(['session_id', 'rank_order']);
        });

        Schema::create('career_matching_runs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('algorithm_version', 40);
            $t->json('input_snapshot');
            $t->string('status', 30); // completed | insufficient_data
            $t->timestamp('created_at')->useCurrent();
            $t->index(['user_id', 'created_at']);
        });

        Schema::create('career_matching_results', function (Blueprint $t) {
            $t->id();
            $t->foreignId('run_id')->constrained('career_matching_runs')->cascadeOnDelete();
            $t->foreignId('occupation_id')->constrained()->restrictOnDelete();
            $t->unsignedSmallInteger('rank_order');
            $t->decimal('score', 5, 2)->nullable();
            $t->string('relevance_label', 40)->nullable();
            $t->json('reasons')->nullable();
            $t->json('supporting_skills')->nullable();
            $t->json('gaps')->nullable();
            $t->json('requirement_status')->nullable();
            $t->unique(['run_id', 'occupation_id']);
            $t->index(['run_id', 'rank_order']);
        });

        Schema::create('skill_gap_analyses', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('occupation_id')->constrained()->restrictOnDelete();
            $t->foreignId('matching_result_id')->nullable()->constrained('career_matching_results')->nullOnDelete();
            $t->string('algorithm_version', 40);
            $t->timestamp('created_at')->useCurrent();
            $t->index(['user_id', 'occupation_id', 'created_at']);
        });

        Schema::create('skill_gap_results', function (Blueprint $t) {
            $t->id();
            $t->foreignId('analysis_id')->constrained('skill_gap_analyses')->cascadeOnDelete();
            $t->foreignId('skill_id')->constrained()->restrictOnDelete();
            $t->unsignedTinyInteger('current_level')->nullable(); // NULL = unknown
            $t->unsignedTinyInteger('target_level');
            $t->string('requirement_type', 20);
            $t->smallInteger('gap_value')->nullable();
            $t->string('status', 20); // met | gap | unknown
            $t->unique(['analysis_id', 'skill_id']);
        });

        Schema::create('analysis_snapshots', function (Blueprint $t) {
            $t->id();
            $t->foreignId('matching_run_id')->nullable()->unique()->constrained('career_matching_runs')->cascadeOnDelete();
            $t->foreignId('skill_gap_analysis_id')->nullable()->unique()->constrained('skill_gap_analyses')->cascadeOnDelete();
            $t->string('algorithm_version', 40);
            $t->json('payload');
            $t->timestamp('created_at')->useCurrent(); // append-only: tanpa updated_at
        });

        // Catatan: 'tepat satu FK terisi' dijaga di service (MySQL melarang CHECK pada kolom FK ber-CASCADE).
    }

    public function down(): void
    {
        foreach (['analysis_snapshots', 'skill_gap_results', 'skill_gap_analyses', 'career_matching_results', 'career_matching_runs', 'career_exploration_results', 'career_exploration_sessions'] as $n) {
            Schema::dropIfExists($n);
        }
    }
};
