<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// SEMENTARA (stub BE-02) — pakai versi BE-01 saat merge. Relasi occupationSkills() wajib ada.
class Occupation extends Model
{
    protected $guarded = [];

    public function occupationSkills()
    {
        return $this->hasMany(OccupationSkill::class);
    }
}
