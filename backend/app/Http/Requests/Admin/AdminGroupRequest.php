<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $groupId = $this->route('group');
        $isUpdate = (bool) $groupId;

        return [
            'subcategory_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:occupation_subcategories,id',
                ]
            ),
            'code' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:60',
                    Rule::unique('occupation_groups', 'code')->ignore($groupId),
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
            'subcategory_id.required' => 'Subkategori induk wajib diisi.',
            'subcategory_id.integer' => 'Subkategori induk harus berupa angka.',
            'subcategory_id.exists' => 'Subkategori induk tidak ditemukan.',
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

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $publicationStatus = $this->input('publication_status');

            if ($publicationStatus === 'published') {
                $subcategoryId = $this->input('subcategory_id');
                $subcategory = \App\Models\OccupationSubcategory::find($subcategoryId);

                if (! $subcategory || $subcategory->publication_status !== 'published') {
                    $validator->errors()->add(
                        'subcategory_id',
                        'Grup tidak dapat dipublish jika subkategori induk belum publish.'
                    );
                }
            }
        });
    }
}
