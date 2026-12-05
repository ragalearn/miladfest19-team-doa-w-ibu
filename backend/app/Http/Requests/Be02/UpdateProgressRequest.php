<?php

namespace App\Http\Requests\Be02;

use Illuminate\Validation\Rule;

class UpdateProgressRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return ['status' => ['required', Rule::in(['not_started', 'in_progress', 'done'])]];
    }
}
