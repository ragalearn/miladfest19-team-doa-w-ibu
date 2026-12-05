<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CareerRoadmap extends Model
{
    protected $table = 'career_roadmaps';
    protected $fillable = ['occupation_id','title','description','publication_status'];

    public function occupation()
    {
        return $this->belongsTo(Occupation::class);
    }

    public function stages()
    {
        return $this->hasMany(RoadmapStage::class, 'roadmap_id');
    }
}
