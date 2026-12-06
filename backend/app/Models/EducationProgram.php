<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['code', 'level', 'field', 'program_name', 'description', 'publication_status'])]
class EducationProgram extends Model
{
    use HasFactory;

    public function occupationEducations(): HasMany
    {
        return $this->hasMany(OccupationEducation::class, 'education_program_id');
    }

    /**
     * Review queue and dashboard use a generic "name" field. Education
     * programs store the display label in program_name.
     */
    public function getNameAttribute(): string
    {
        return (string) $this->program_name;
    }
}
