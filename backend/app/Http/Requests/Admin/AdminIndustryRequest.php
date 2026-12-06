<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminIndustryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $industryId = $this->route('industry');
        $isUpdate = (bool) $industryId;

        return [
            'code' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:60',
                    Rule::unique('industries', 'code')->ignore($industryId),
                ]
            ),
            'name' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:255',
                    Rule::unique('industries', 'name')->ignore($industryId),
                ]
            ),
            'description' => ['nullable', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.required' => 'Kode wajib diisi.',
            'code.string' => 'Kode harus berupa teks.',
            'code.max' => 'Kode maksimal 60 karakter.',
            'code.unique' => 'Kode sudah digunakan.',
            'name.required' => 'Nama wajib diisi.',
            'name.string' => 'Nama harus berupa teks.',
            'name.max' => 'Nama maksimal 255 karakter.',
            'name.unique' => 'Nama sudah digunakan.',
            'description.string' => 'Deskripsi harus berupa teks.',
        ];
    }
}
