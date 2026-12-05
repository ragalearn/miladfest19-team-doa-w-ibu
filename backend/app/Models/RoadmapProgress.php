<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RoadmapProgress extends Model
{
    protected $table = 'roadmap_progress';
    protected $fillable = ['user_roadmap_id','stage_id','status'];
    const CREATED_AT = null;
    const UPDATED_AT = 'updated_at';

    public function stage()
    {
        return $this->belongsTo(RoadmapStage::class, 'stage_id');
    }
}
