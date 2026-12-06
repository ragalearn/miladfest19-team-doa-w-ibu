<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Concerns\Immutable;

class CareerMatchingResult extends Model
{
    use Immutable;

    protected $table = 'career_matching_results';
    protected $fillable = ['run_id','occupation_id','rank_order','score','relevance_label','reasons','supporting_skills','gaps','requirement_status'];
    public $timestamps = false;

    protected function casts(): array
    {
        return ['score' => 'decimal:2','reasons' => 'array','supporting_skills' => 'array','gaps' => 'array','requirement_status' => 'array'];
    }

    public function run()
    {
        return $this->belongsTo(CareerMatchingRun::class, 'run_id');
    }

    public function occupation()
    {
        return $this->belongsTo(Occupation::class);
    }
}
