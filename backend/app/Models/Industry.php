<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['code', 'name', 'description', 'publication_status'])]
class Industry extends Model
{
    use HasFactory;

    public function workplaceTypes(): HasMany
    {
        return $this->hasMany(WorkplaceType::class, 'industry_id');
    }
}
