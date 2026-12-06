<?php

namespace App\Http\Requests\Be02;

class StoreAiMessageRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return ['content' => 'required|string|max:2000'];
    }
}
