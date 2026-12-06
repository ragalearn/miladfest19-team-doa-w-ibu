<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Concerns\Immutable;

class CareerMatchingRun extends Model
{
    use Immutable;

    protected $table = 'career_matching_runs';
    protected $fillable = ['user_id','algorithm_version','input_snapshot','status'];
    public $timestamps = false;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['input_snapshot' => 'array'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function results()
    {
        return $this->hasMany(CareerMatchingResult::class, 'run_id');
    }
}
