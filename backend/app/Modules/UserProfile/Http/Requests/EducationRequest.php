<?php

namespace App\Modules\UserProfile\Http\Requests;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;

#[FailOnUnknownFields]
class EducationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'education_level' => [
                'required',
                'string',
                'max:100',
            ],
            'program_name' => [
                'nullable',
                'string',
                'max:150',
            ],
            'institution' => [
                'nullable',
                'string',
                'max:150',
            ],
            'qualification' => [
                'nullable',
                'string',
                'max:150',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'education_level.required' => 'Tingkat pendidikan wajib diisi.',
            'education_level.string' => 'Tingkat pendidikan harus berupa teks.',
            'education_level.max' => 'Tingkat pendidikan maksimal 100 karakter.',
            'program_name.string' => 'Nama program harus berupa teks.',
            'program_name.max' => 'Nama program maksimal 150 karakter.',
            'institution.string' => 'Institusi harus berupa teks.',
            'institution.max' => 'Institusi maksimal 150 karakter.',
            'qualification.string' => 'Kualifikasi harus berupa teks.',
            'qualification.max' => 'Kualifikasi maksimal 150 karakter.',
        ];
    }
}
