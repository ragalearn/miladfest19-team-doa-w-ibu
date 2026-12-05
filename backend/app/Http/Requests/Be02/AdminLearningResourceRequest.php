<?php

namespace App\Http\Requests\Be02;

use Illuminate\Validation\Rule;

class AdminLearningResourceRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'skill_id' => 'nullable|integer|exists:skills,id',
            'name' => 'required|string|max:255',
            'type' => 'required|string|max:40',
            'provider' => 'nullable|string|max:255',
            'url' => 'nullable|url|max:500',
            'source_id' => 'nullable|integer|min:1',
            'publication_status' => ['sometimes', Rule::in(config('careerpath.publication_statuses'))],
        ];
    }
}
