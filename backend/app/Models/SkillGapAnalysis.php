<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Concerns\Immutable;

class SkillGapAnalysis extends Model
{
    use Immutable;

    protected $table = 'skill_gap_analyses';
    protected $fillable = ['user_id','occupation_id','matching_result_id','algorithm_version'];
    public $timestamps = false;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function occupation()
    {
        return $this->belongsTo(Occupation::class);
    }

    public function results()
    {
        return $this->hasMany(SkillGapResult::class, 'analysis_id');
    }
}
