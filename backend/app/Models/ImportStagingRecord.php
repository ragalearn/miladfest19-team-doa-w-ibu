<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'import_batch_id', 'sheet_name', 'row_number', 'entity_type',
    'unique_key', 'validated_payload', 'validation_state',
])]
class ImportStagingRecord extends Model
{
    use HasFactory;

    public $timestamps = true;

    protected $casts = [
        'row_number' => 'integer',
        'validated_payload' => 'array',
    ];

    public function batch(): BelongsTo
    {
        return $this->belongsTo(ImportBatch::class, 'import_batch_id');
    }
}
