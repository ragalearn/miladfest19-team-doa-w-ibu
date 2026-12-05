<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('saved_careers', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('occupation_id')->constrained()->restrictOnDelete();
            $t->timestamp('created_at')->useCurrent();
            $t->unique(['user_id', 'occupation_id']);
        });

        Schema::create('user_roadmaps', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('roadmap_id')->constrained('career_roadmaps')->restrictOnDelete();
            $t->foreignId('matching_run_id')->nullable()->constrained('career_matching_runs')->nullOnDelete();
            $t->string('status', 20)->default('active');
            $t->timestamps();
            $t->index(['user_id', 'roadmap_id']);
        });

        Schema::create('roadmap_progress', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_roadmap_id')->constrained('user_roadmaps')->cascadeOnDelete();
            $t->foreignId('stage_id')->constrained('roadmap_stages')->restrictOnDelete();
            $t->string('status', 20)->default('not_started'); // not_started | in_progress | done
            $t->timestamp('updated_at')->nullable();
            $t->unique(['user_roadmap_id', 'stage_id']);
        });

        Schema::create('ai_conversations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title')->nullable();
            $t->string('mode', 20)->default('fallback'); // live | fallback
            $t->timestamps();
        });

        Schema::create('ai_messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('conversation_id')->constrained('ai_conversations')->cascadeOnDelete();
            $t->string('role', 20);
            $t->text('content');
            $t->string('provider_mode', 20)->default('fallback');
            $t->timestamp('created_at')->useCurrent();
            $t->index(['conversation_id', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach (['ai_messages', 'ai_conversations', 'roadmap_progress', 'user_roadmaps', 'saved_careers'] as $n) {
            Schema::dropIfExists($n);
        }
    }
};
