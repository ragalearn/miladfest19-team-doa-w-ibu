<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'import_batch_id', 'sheet_name', 'entity_type', 'status',
    'total_rows', 'valid_rows', 'error_rows', 'warning_rows', 'duplicate_rows',
])]
class ImportBatchSheet extends Model
{
    use HasFactory;

    public $timestamps = true;

    protected $casts = [
        'total_rows' => 'integer',
        'valid_rows' => 'integer',
        'error_rows' => 'integer',
        'warning_rows' => 'integer',
        'duplicate_rows' => 'integer',
    ];

    public function batch(): BelongsTo
    {
        return $this->belongsTo(ImportBatch::class, 'import_batch_id');
    }
}
