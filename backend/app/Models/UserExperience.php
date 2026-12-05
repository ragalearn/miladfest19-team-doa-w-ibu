<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserExperience extends Model
{
    protected $table = 'user_experiences';
    protected $fillable = ['user_id','experience_type','title','description','started_at','ended_at'];

    protected function casts(): array
    {
        return ['started_at' => 'date','ended_at' => 'date'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
