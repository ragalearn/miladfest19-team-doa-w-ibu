<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RoadmapStage extends Model
{
    protected $table = 'roadmap_stages';
    protected $fillable = ['roadmap_id','sequence_order','title','objective','actions','estimated_weeks','source_id'];
    public $timestamps = false;

    public function roadmap()
    {
        return $this->belongsTo(CareerRoadmap::class, 'roadmap_id');
    }

    public function skills()
    {
        return $this->belongsToMany(Skill::class, 'roadmap_stage_skills', 'stage_id', 'skill_id');
    }

    public function resources()
    {
        return $this->belongsToMany(LearningResource::class, 'roadmap_stage_resources', 'stage_id', 'resource_id');
    }
}
