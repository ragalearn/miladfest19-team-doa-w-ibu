<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'uploaded_by', 'original_filename', 'storage_path', 'storage_disk',
    'file_size', 'file_hash', 'template_version', 'import_mode',
    'status', 'sheet_count', 'total_rows', 'valid_rows', 'error_rows',
    'warning_rows', 'duplicate_rows', 'validation_summary',
    'uploaded_at', 'validated_at', 'committed_at',
])]
class ImportBatch extends Model
{
    use HasFactory;

    public $timestamps = true;

    protected $casts = [
        'file_size' => 'integer',
        'sheet_count' => 'integer',
        'total_rows' => 'integer',
        'valid_rows' => 'integer',
        'error_rows' => 'integer',
        'warning_rows' => 'integer',
        'duplicate_rows' => 'integer',
        'validation_summary' => 'array',
        'uploaded_at' => 'datetime',
        'validated_at' => 'datetime',
        'committed_at' => 'datetime',
    ];

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function sheets(): HasMany
    {
        return $this->hasMany(ImportBatchSheet::class, 'import_batch_id');
    }

    public function validationErrors(): HasMany
    {
        return $this->hasMany(ImportValidationError::class, 'import_batch_id');
    }

    public function stagingRecords(): HasMany
    {
        return $this->hasMany(ImportStagingRecord::class, 'import_batch_id');
    }
}
