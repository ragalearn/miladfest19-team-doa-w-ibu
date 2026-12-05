<?php

namespace App\Http\Requests\Be02;

use Illuminate\Validation\Rule;

/** Aturan untuk me/{educations|experiences|interests}; dipilih dari parameter rute {resource}. */
class ProfileResourceRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return match ($this->route('resource')) {
            'educations' => [
                'education_level' => 'required|string|max:100',
                'program_name' => 'nullable|string|max:150',
                'institution' => 'nullable|string|max:150',
                'qualification' => 'nullable|string|max:150',
            ],
            'experiences' => [
                'experience_type' => ['required', Rule::in(['job', 'internship', 'project', 'practice', 'organization'])],
                'title' => 'required|string|max:200',
                'description' => 'nullable|string|max:3000',
                'started_at' => 'nullable|date',
                'ended_at' => 'nullable|date|after_or_equal:started_at',
            ],
            'interests' => [
                'occupation_id' => 'nullable|integer|exists:occupations,id',
                'category_code' => 'nullable|string|max:50',
                'notes' => 'nullable|string|max:255',
            ],
            default => [],
        };
    }
}
