<?php

namespace App\Http\Requests\Be02;

class GuideIndexRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return ['skill_id' => 'required|integer|exists:skills,id'];
    }
}
