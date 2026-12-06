<?php

namespace App\Http\Requests\Be02;

class StartRoadmapRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'roadmap_id' => 'required|integer|exists:career_roadmaps,id',
            'matching_run_id' => 'nullable|integer|exists:career_matching_runs,id',
        ];
    }
}
