<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_profiles', function (Blueprint $table) {
            $table->id();

            // Foreign key ke users.id, unik satu profil per user.
            $table->foreignId('user_id')->unique()->constrained()->onDelete('cascade');

            // Informasi profil karir.
            $table->string('education_status', 100)->nullable();
            $table->string('field_of_study', 150)->nullable();
            $table->string('age_range', 20)->nullable();
            $table->string('location', 150)->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_profiles');
    }
};
