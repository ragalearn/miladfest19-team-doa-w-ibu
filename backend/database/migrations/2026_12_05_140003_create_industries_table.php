<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('industries', function (Blueprint $table) {
            $table->id();
            $table->string('code', 60)->unique();
            $table->string('name', 255);
            $table->text('description')->nullable();
            $table->string('publication_status', 20)->default('draft');
            $table->timestamps();

            $table->index('publication_status');
            $table->index('code');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('industries');
    }
};
