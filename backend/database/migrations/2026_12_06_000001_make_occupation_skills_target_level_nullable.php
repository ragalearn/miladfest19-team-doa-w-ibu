<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('occupation_skills', function (Blueprint $table) {
            $table->unsignedTinyInteger('target_level')->nullable()->default(null)->change();
        });
    }

    public function down(): void
    {
        Schema::table('occupation_skills', function (Blueprint $table) {
            $table->unsignedTinyInteger('target_level')->default(1)->change();
        });
    }
};
