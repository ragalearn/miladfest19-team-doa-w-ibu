<?php

namespace App\Http\Requests\Be02;

class UpsertProfileRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'education_status' => 'nullable|string|max:100',
            'field_of_study' => 'nullable|string|max:150',
            'age_range' => 'nullable|string|max:20',
            'location' => 'nullable|string|max:150',
        ];
    }
}
