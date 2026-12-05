<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('occupation_groups', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('subcategory_id');
            $table->string('code', 60)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('publication_status', 20)->default('draft');
            $table->timestamps();

            $table->foreign('subcategory_id')
                ->references('id')
                ->on('occupation_subcategories')
                ->restrictOnDelete();

            $table->index('subcategory_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('occupation_groups');
    }
};
