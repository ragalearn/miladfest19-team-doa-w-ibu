<?php

namespace App\Http\Requests\Be02;

class UpdateUserSkillRequest extends Be02FormRequest
{
    public function rules(): array
    {
        $r = config('careerpath.skill_levels');

        return [
            'current_level' => ['nullable', 'integer', 'between:'.$r['min'].','.$r['max']],
            'source_type' => 'nullable|string|max:30',
        ];
    }
}
