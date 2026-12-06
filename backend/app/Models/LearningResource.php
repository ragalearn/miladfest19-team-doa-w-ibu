<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LearningResource extends Model
{
    protected $table = 'learning_resources';
    protected $fillable = ['skill_id','name','type','provider','url','source_id','publication_status'];

    public function skill()
    {
        return $this->belongsTo(Skill::class);
    }
}
