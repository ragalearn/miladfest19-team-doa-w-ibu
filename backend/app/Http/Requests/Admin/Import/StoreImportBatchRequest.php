<?php

namespace App\Http\Requests\Admin\Import;

use Illuminate\Foundation\Http\FormRequest;

class StoreImportBatchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'file' => 'required|file',
        ];
    }

    public function messages(): array
    {
        return [
            'file.required' => 'File Excel harus diunggah.',
            'file.file' => 'File yang diunggah tidak valid.',
        ];
    }
}
