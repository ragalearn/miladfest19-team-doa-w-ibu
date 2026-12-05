<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_experiences', function (Blueprint $table) {
            $table->id();

            // Foreign key ke users.id, terindeks.
            $table->foreignId('user_id')->constrained()->onDelete('cascade');

            // Informasi pengalaman kerja atau organisasi.
            $table->string('experience_type', 30);
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->date('started_at')->nullable();
            $table->date('ended_at')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_experiences');
    }
};
