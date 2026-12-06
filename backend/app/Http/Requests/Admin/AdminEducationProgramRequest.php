<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminEducationProgramRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $programId = $this->route('educationProgram');
        $isUpdate = (bool) $programId;

        return [
            'code' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:60',
                    Rule::unique('education_programs', 'code')->ignore($programId),
                ]
            ),
            'level' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                ['string', 'max:50']
            ),
            'field' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                ['string', 'max:100']
            ),
            'program_name' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                ['string', 'max:255']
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
            'level.required' => 'Tingkat pendidikan wajib diisi.',
            'level.string' => 'Tingkat pendidikan harus berupa teks.',
            'level.max' => 'Tingkat pendidikan maksimal 50 karakter.',
            'field.required' => 'Bidang studi wajib diisi.',
            'field.string' => 'Bidang studi harus berupa teks.',
            'field.max' => 'Bidang studi maksimal 100 karakter.',
            'program_name.required' => 'Nama program wajib diisi.',
            'program_name.string' => 'Nama program harus berupa teks.',
            'program_name.max' => 'Nama program maksimal 255 karakter.',
            'description.string' => 'Deskripsi harus berupa teks.',
        ];
    }
}
