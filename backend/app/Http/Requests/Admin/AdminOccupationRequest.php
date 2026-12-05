<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminOccupationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $occupationId = $this->route('occupation');
        $isUpdate = (bool) $occupationId;

        return [
            'group_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:occupation_groups,id',
                ]
            ),
            'code' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:60',
                    Rule::unique('occupations', 'code')->ignore($occupationId),
                ]
            ),
            'slug' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    Rule::unique('occupations', 'slug')->ignore($occupationId),
                ]
            ),
            'name' => ['required', 'string', 'max:255'],
            'summary' => ['nullable', 'string'],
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
            'group_id.required' => 'Grup induk wajib diisi.',
            'group_id.integer' => 'Grup induk harus berupa angka.',
            'group_id.exists' => 'Grup induk tidak ditemukan.',
            'code.required' => 'Kode wajib diisi.',
            'code.string' => 'Kode harus berupa teks.',
            'code.max' => 'Kode maksimal 60 karakter.',
            'code.unique' => 'Kode sudah digunakan.',
            'slug.required' => 'Slug wajib diisi.',
            'slug.string' => 'Slug harus berupa teks.',
            'slug.unique' => 'Slug sudah digunakan.',
            'name.required' => 'Nama wajib diisi.',
            'name.string' => 'Nama harus berupa teks.',
            'name.max' => 'Nama maksimal 255 karakter.',
            'summary.string' => 'Ringkasan harus berupa teks.',
            'publication_status.in' => 'Status publikasi tidak valid.',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $publicationStatus = $this->input('publication_status');

            if ($publicationStatus === 'published') {
                $groupId = $this->input('group_id');
                $group = \App\Models\OccupationGroup::find($groupId);

                if (! $group || $group->publication_status !== 'published') {
                    $validator->errors()->add(
                        'group_id',
                        'Profesi tidak dapat dipublish jika grup induk belum publish.'
                    );
                }
            }
        });
    }
}
