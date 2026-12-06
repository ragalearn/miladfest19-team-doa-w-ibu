<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['subcategory_id', 'code', 'name', 'description', 'publication_status'])]
class OccupationGroup extends Model
{
    use HasFactory;

    public function subcategory(): BelongsTo
    {
        return $this->belongsTo(OccupationSubcategory::class, 'subcategory_id');
    }

    public function occupations(): HasMany
    {
        return $this->hasMany(Occupation::class, 'group_id');
    }
}
