<?php

namespace App\Http\Requests\Be02;

use Illuminate\Validation\Rule;

class AdminStageRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'sequence_order' => [
                'required', 'integer', 'min:1', 'max:65535',
                Rule::unique('roadmap_stages', 'sequence_order')
                    ->where('roadmap_id', $this->route('id'))
                    ->ignore($this->route('stageId')),
            ],
            'title' => 'required|string|max:255',
            'objective' => 'required|string|max:5000',
            'actions' => 'nullable|string|max:5000',
            'estimated_weeks' => 'nullable|integer|min:1|max:520',
            'source_id' => 'nullable|integer|min:1',
            'skill_ids' => 'sometimes|array|max:50',
            'skill_ids.*' => 'integer|distinct|exists:skills,id',
            'resource_ids' => 'sometimes|array|max:50',
            'resource_ids.*' => 'integer|distinct|exists:learning_resources,id',
        ];
    }
}
