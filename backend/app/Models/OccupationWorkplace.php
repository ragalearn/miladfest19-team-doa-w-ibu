<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['occupation_id', 'workplace_type_id', 'relevance_reason', 'activity_example', 'source_id'])]
class OccupationWorkplace extends Model
{
    use HasFactory;

    protected $table = 'occupation_workplaces';

    public function occupation(): BelongsTo
    {
        return $this->belongsTo(Occupation::class, 'occupation_id');
    }

    public function workplaceType(): BelongsTo
    {
        return $this->belongsTo(WorkplaceType::class, 'workplace_type_id');
    }

    public function source(): BelongsTo
    {
        return $this->belongsTo(DataSource::class, 'source_id');
    }
}
