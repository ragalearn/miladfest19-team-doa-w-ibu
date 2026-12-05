<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserWorkPreference extends Model
{
    protected $table = 'user_work_preferences';
    protected $fillable = ['user_id','preference_code'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
