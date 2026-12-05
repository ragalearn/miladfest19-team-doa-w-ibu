<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CareerExplorationResult extends Model
{
    protected $table = 'career_exploration_results';
    protected $fillable = ['session_id','occupation_id','rank_order'];
    public $timestamps = false;

    public function occupation()
    {
        return $this->belongsTo(Occupation::class);
    }
}
