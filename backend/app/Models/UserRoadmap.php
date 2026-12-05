<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserRoadmap extends Model
{
    protected $table = 'user_roadmaps';
    protected $fillable = ['user_id','roadmap_id','matching_run_id','status'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function roadmap()
    {
        return $this->belongsTo(CareerRoadmap::class, 'roadmap_id');
    }

    public function progress()
    {
        return $this->hasMany(RoadmapProgress::class, 'user_roadmap_id');
    }
}
