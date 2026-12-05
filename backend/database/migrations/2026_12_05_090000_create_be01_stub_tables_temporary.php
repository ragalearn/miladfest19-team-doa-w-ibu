<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 | SEMENTARA — HAPUS file ini saat migration BE-01 (skills, occupation_groups, occupations,
 | occupation_skills) sudah masuk ke integration. Hanya membuat tabel bila belum ada,
 | supaya BE-02 bisa dites sebelum BE-01 selesai. Kolom = asumsi minimal BE-02.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('skills')) {
            Schema::create('skills', function (Blueprint $t) {
                $t->id();
                $t->string('code', 60)->nullable()->unique();
                $t->string('name');
                $t->text('description')->nullable();
                $t->timestamps();
            });
        }
        if (! Schema::hasTable('occupation_groups')) {
            Schema::create('occupation_groups', function (Blueprint $t) {
                $t->id();
                $t->string('code', 60)->nullable()->unique();
                $t->string('name');
                $t->string('status', 20)->default('draft');
                $t->timestamps();
            });
        }
        if (! Schema::hasTable('occupations')) {
            Schema::create('occupations', function (Blueprint $t) {
                $t->id();
                $t->foreignId('group_id')->nullable()->constrained('occupation_groups')->nullOnDelete();
                $t->string('code', 60)->nullable()->unique();
                $t->string('slug')->nullable()->unique();
                $t->string('name');
                $t->text('summary')->nullable();
                $t->string('status', 20)->default('draft');
                $t->timestamps();
            });
        }
        if (! Schema::hasTable('occupation_skills')) {
            Schema::create('occupation_skills', function (Blueprint $t) {
                $t->id();
                $t->foreignId('occupation_id')->constrained()->cascadeOnDelete();
                $t->foreignId('skill_id')->constrained()->restrictOnDelete();
                $t->string('requirement_type', 20)->default('required');
                $t->unsignedTinyInteger('target_level')->default(1);
                $t->unsignedTinyInteger('priority')->nullable();
                $t->timestamps();
                $t->unique(['occupation_id', 'skill_id']);
            });
        }
    }

    public function down(): void
    {
        foreach (['occupation_skills', 'occupations', 'occupation_groups', 'skills'] as $n) {
            Schema::dropIfExists($n);
        }
    }
};
