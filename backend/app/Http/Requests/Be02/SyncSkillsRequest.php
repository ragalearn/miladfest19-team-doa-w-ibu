<?php

namespace App\Http\Requests\Be02;

class SyncSkillsRequest extends Be02FormRequest
{
    public function rules(): array
    {
        $r = config('careerpath.skill_levels');

        return [
            'skills' => 'required|array|max:200',
            'skills.*.skill_id' => 'required|integer|exists:skills,id',
            // NULL = unknown (bukan 0)
            'skills.*.current_level' => ['nullable', 'integer', 'between:'.$r['min'].','.$r['max']],
        ];
    }
}
