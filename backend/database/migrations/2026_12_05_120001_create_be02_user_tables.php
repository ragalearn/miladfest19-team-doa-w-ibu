<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// BE02-00 | Bergantung pada tabel BE-01: users, skills, occupations
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_skills', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('skill_id')->constrained()->restrictOnDelete();
            // NULL = unknown (bukan 0). Rentang final menunggu API-OD-04.
            $t->unsignedTinyInteger('current_level')->nullable();
            $t->string('source_type', 30)->default('self_report');
            $t->timestamps();
            $t->unique(['user_id', 'skill_id']);
            $t->index('skill_id');
        });

        Schema::create('user_interests', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('occupation_id')->nullable()->constrained()->restrictOnDelete();
            $t->string('category_code', 50)->nullable();
            $t->string('notes')->nullable();
            $t->timestamps();
        });

        Schema::create('user_work_preferences', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('preference_code', 50); // termasuk 'unknown' (Belum Tahu)
            $t->timestamps();
            $t->unique(['user_id', 'preference_code']);
        });
    }

    public function down(): void
    {
        foreach (['user_work_preferences', 'user_interests', 'user_skills'] as $n) {
            Schema::dropIfExists($n);
        }
    }
};
