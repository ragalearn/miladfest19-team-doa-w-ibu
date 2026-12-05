<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['code', 'name', 'description'])]
class Skill extends Model
{
    use HasFactory;

    public function occupationSkills(): HasMany
    {
        return $this->hasMany(OccupationSkill::class, 'skill_id');
    }

    public function occupations(): BelongsToMany
    {
        return $this->belongsToMany(Occupation::class, 'occupation_skills', 'skill_id', 'occupation_id')
            ->withPivot(['requirement_type', 'target_level', 'priority'])
            ->withTimestamps();
    }
}
