<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $categoryId = $this->route('category');
        $isUpdate = (bool) $categoryId;

        return [
            'code' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:60',
                    Rule::unique('occupation_categories', 'code')->ignore($categoryId),
                ]
            ),
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'publication_status' => [
                'nullable',
                'string',
                Rule::in(['draft', 'review', 'approved', 'published', 'archived']),
            ],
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
            'description.string' => 'Deskripsi harus berupa teks.',
            'publication_status.in' => 'Status publikasi tidak valid.',
        ];
    }
}
