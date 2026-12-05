<?php

namespace App\Http\Requests\Be02;

class StoreSavedCareerRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return ['occupation_id' => 'required|integer|exists:occupations,id'];
    }
}
