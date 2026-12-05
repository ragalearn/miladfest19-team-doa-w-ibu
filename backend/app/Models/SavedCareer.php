<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SavedCareer extends Model
{
    protected $table = 'saved_careers';
    protected $fillable = ['user_id','occupation_id'];
    public $timestamps = false;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function occupation()
    {
        return $this->belongsTo(Occupation::class);
    }
}
