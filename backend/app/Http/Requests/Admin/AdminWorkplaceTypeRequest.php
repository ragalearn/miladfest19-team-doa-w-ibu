<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminWorkplaceTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $workplaceTypeId = $this->route('workplaceType');
        $isUpdate = (bool) $workplaceTypeId;

        return [
            'industry_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                ['integer', 'exists:industries,id']
            ),
            'code' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:60',
                    Rule::unique('workplace_types', 'code')->ignore($workplaceTypeId),
                ]
            ),
            'name' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:255',
                    Rule::unique('workplace_types', 'name')->ignore($workplaceTypeId),
                ]
            ),
            'description' => ['nullable', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'industry_id.required' => 'Industri wajib diisi.',
            'industry_id.integer' => 'Industri harus berupa angka.',
            'industry_id.exists' => 'Industri tidak ditemukan.',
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
