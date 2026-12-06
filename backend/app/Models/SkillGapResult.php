<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Concerns\Immutable;

class SkillGapResult extends Model
{
    use Immutable;

    protected $table = 'skill_gap_results';
    protected $fillable = ['analysis_id','skill_id','current_level','target_level','requirement_type','gap_value','status'];
    public $timestamps = false;

    public function skill()
    {
        return $this->belongsTo(Skill::class);
    }
}
