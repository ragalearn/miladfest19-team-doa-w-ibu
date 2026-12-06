<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminSubcategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $subcategoryId = $this->route('subcategory');
        $isUpdate = (bool) $subcategoryId;

        return [
            'category_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:occupation_categories,id',
                ]
            ),
            'code' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:60',
                    Rule::unique('occupation_subcategories', 'code')->ignore($subcategoryId),
                ]
            ),
            'name' => ['required', 'string', 'max:255'],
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
            'category_id.required' => 'Kategori induk wajib diisi.',
            'category_id.integer' => 'Kategori induk harus berupa angka.',
            'category_id.exists' => 'Kategori induk tidak ditemukan.',
            'code.required' => 'Kode wajib diisi.',
            'code.string' => 'Kode harus berupa teks.',
            'code.max' => 'Kode maksimal 60 karakter.',
            'code.unique' => 'Kode sudah digunakan.',
            'name.required' => 'Nama wajib diisi.',
            'name.string' => 'Nama harus berupa teks.',
            'name.max' => 'Nama maksimal 255 karakter.',
            'publication_status.in' => 'Status publikasi tidak valid.',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $publicationStatus = $this->input('publication_status');

            if ($publicationStatus === 'published') {
                $categoryId = $this->input('category_id');
                $category = \App\Models\OccupationCategory::find($categoryId);

                if (! $category || $category->publication_status !== 'published') {
                    $validator->errors()->add(
                        'category_id',
                        'Subkategori tidak dapat dipublish jika kategori induk belum publish.'
                    );
                }
            }
        });
    }
}
