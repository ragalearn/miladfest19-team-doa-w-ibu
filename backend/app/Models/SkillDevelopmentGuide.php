<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SkillDevelopmentGuide extends Model
{
    protected $table = 'skill_development_guides';
    protected $fillable = ['skill_id','target_level','objective','suggested_activity','practice_task','project_case','sequence_order','source_id','publication_status'];

    public function skill()
    {
        return $this->belongsTo(Skill::class);
    }
}
