<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Concerns\Immutable;

class AnalysisSnapshot extends Model
{
    use Immutable;

    protected $table = 'analysis_snapshots';
    protected $fillable = ['matching_run_id','skill_gap_analysis_id','algorithm_version','payload'];
    public $timestamps = false;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['payload' => 'array'];
    }
}
