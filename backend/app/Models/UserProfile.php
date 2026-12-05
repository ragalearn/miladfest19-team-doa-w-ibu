<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserProfile extends Model
{
    protected $table = 'user_profiles';
    protected $fillable = ['user_id','education_status','field_of_study','age_range','location'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
