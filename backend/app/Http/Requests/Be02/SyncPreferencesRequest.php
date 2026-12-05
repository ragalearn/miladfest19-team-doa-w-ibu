<?php

namespace App\Http\Requests\Be02;

class SyncPreferencesRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'preferences' => 'required|array|max:30',
            'preferences.*' => 'string|max:50',
        ];
    }
}
