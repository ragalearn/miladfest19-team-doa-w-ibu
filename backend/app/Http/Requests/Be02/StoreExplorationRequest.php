<?php

namespace App\Http\Requests\Be02;

class StoreExplorationRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'q' => 'nullable|string|max:100',
            'group_id' => 'nullable|integer|exists:occupation_groups,id',
        ];
    }
}
