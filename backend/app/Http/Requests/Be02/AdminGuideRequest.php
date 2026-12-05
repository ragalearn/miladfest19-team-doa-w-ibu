<?php

namespace App\Http\Requests\Be02;

use Illuminate\Validation\Rule;

class AdminGuideRequest extends Be02FormRequest
{
    public function rules(): array
    {
        $lv = config('careerpath.skill_levels');

        return [
            'skill_id' => 'required|integer|exists:skills,id',
            'target_level' => ['nullable', 'integer', 'between:'.$lv['min'].','.$lv['max']],
            'objective' => 'required|string|max:5000',
            'suggested_activity' => 'nullable|string|max:5000',
            'practice_task' => 'nullable|string|max:5000',
            'project_case' => 'nullable|string|max:5000',
            'sequence_order' => 'sometimes|integer|min:1|max:65535',
            'source_id' => 'nullable|integer|min:1',
            'publication_status' => ['sometimes', Rule::in(config('careerpath.publication_statuses'))],
        ];
    }
}
