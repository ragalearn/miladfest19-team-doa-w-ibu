<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('occupations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('group_id');
            $table->string('code', 60)->unique();
            $table->string('slug')->unique();
            $table->string('name');
            $table->text('summary')->nullable();
            $table->string('publication_status', 20)->default('draft');
            $table->timestamps();

            $table->foreign('group_id')
                ->references('id')
                ->on('occupation_groups')
                ->restrictOnDelete();

            $table->index('group_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('occupations');
    }
};
