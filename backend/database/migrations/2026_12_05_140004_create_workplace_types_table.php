<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workplace_types', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('industry_id')->nullable();
            $table->string('code', 60)->unique();
            $table->string('name', 255);
            $table->text('description')->nullable();
            $table->string('publication_status', 20)->default('draft');
            $table->timestamps();

            $table->foreign('industry_id')
                ->references('id')
                ->on('industries')
                ->restrictOnDelete();

            $table->index('publication_status');
            $table->index('code');
            $table->index('industry_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workplace_types');
    }
};
