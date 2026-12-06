<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('occupation_workplaces', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('occupation_id');
            $table->unsignedBigInteger('workplace_type_id');
            $table->text('relevance_reason')->nullable();
            $table->text('activity_example')->nullable();
            $table->unsignedBigInteger('source_id')->nullable();
            $table->timestamps();

            $table->foreign('occupation_id')
                ->references('id')
                ->on('occupations')
                ->cascadeOnDelete();

            $table->foreign('workplace_type_id')
                ->references('id')
                ->on('workplace_types')
                ->restrictOnDelete();

            $table->foreign('source_id')
                ->references('id')
                ->on('data_sources')
                ->nullOnDelete();

            $table->unique(['occupation_id', 'workplace_type_id']);

            $table->index('occupation_id');
            $table->index('workplace_type_id');
            $table->index('source_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('occupation_workplaces');
    }
};
