<?php

namespace App\Http\Requests\Be02;

class StoreSkillGapRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'occupation_id' => 'required|integer|exists:occupations,id',
            'matching_result_id' => 'nullable|integer|exists:career_matching_results,id',
        ];
    }
}
