<?php

namespace App\Http\Requests\Be02;

class StoreUserSkillRequest extends Be02FormRequest
{
    public function rules(): array
    {
        $r = config('careerpath.skill_levels');

        return [
            'skill_id' => 'required|integer|exists:skills,id',
            'current_level' => ['nullable', 'integer', 'between:'.$r['min'].','.$r['max']],
            'source_type' => 'nullable|string|max:30',
        ];
    }
}
