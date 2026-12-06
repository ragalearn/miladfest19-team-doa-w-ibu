<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['group_id', 'code', 'slug', 'name', 'summary', 'publication_status'])]
class Occupation extends Model
{
    use HasFactory;

    public function group(): BelongsTo
    {
        return $this->belongsTo(OccupationGroup::class, 'group_id');
    }

    public function occupationSkills(): HasMany
    {
        return $this->hasMany(OccupationSkill::class, 'occupation_id');
    }

    public function occupationEducations(): HasMany
    {
        return $this->hasMany(OccupationEducation::class, 'occupation_id');
    }

    public function occupationWorkplaces(): HasMany
    {
        return $this->hasMany(OccupationWorkplace::class, 'occupation_id');
    }

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class, 'occupation_skills', 'occupation_id', 'skill_id')
            ->withPivot(['requirement_type', 'target_level', 'priority'])
            ->withTimestamps();
    }
}
