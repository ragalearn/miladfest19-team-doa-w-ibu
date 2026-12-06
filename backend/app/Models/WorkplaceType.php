<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['industry_id', 'code', 'name', 'description', 'publication_status'])]
class WorkplaceType extends Model
{
    use HasFactory;

    public function industry(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Industry::class, 'industry_id');
    }

    public function occupationWorkplaces(): HasMany
    {
        return $this->hasMany(OccupationWorkplace::class, 'workplace_type_id');
    }
}
