<?php

namespace App\Http\Requests\Be02;

use Illuminate\Validation\Rule;

class AdminRoadmapRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'occupation_id' => 'required|integer|exists:occupations,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string|max:5000',
            'publication_status' => ['sometimes', Rule::in(config('careerpath.publication_statuses'))],
        ];
    }
}
