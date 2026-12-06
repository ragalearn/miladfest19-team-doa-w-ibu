<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CareerExplorationSession extends Model
{
    protected $table = 'career_exploration_sessions';
    protected $fillable = ['user_id','filters_snapshot'];
    public $timestamps = false;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['filters_snapshot' => 'array'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function results()
    {
        return $this->hasMany(CareerExplorationResult::class, 'session_id');
    }
}
