<?php

namespace App\Http\Requests\Be02;

class StoreAiConversationRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return ['title' => 'nullable|string|max:150'];
    }
}
