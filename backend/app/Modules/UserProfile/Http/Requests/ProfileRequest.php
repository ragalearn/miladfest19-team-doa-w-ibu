<?php

namespace App\Modules\UserProfile\Http\Requests;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;

#[FailOnUnknownFields]
class ProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'display_name' => [
                'required',
                'string',
                'max:100',
            ],
            'education_status' => [
                'nullable',
                'string',
                'max:100',
            ],
            'field_of_study' => [
                'nullable',
                'string',
                'max:150',
            ],
            'age_range' => [
                'nullable',
                'string',
                'max:20',
            ],
            'location' => [
                'nullable',
                'string',
                'max:150',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'display_name.required' => 'Nama tampilan wajib diisi.',
            'display_name.string' => 'Nama tampilan harus berupa teks.',
            'display_name.max' => 'Nama tampilan maksimal 100 karakter.',
            'education_status.string' => 'Status pendidikan harus berupa teks.',
            'education_status.max' => 'Status pendidikan maksimal 100 karakter.',
            'field_of_study.string' => 'Bidang studi harus berupa teks.',
            'field_of_study.max' => 'Bidang studi maksimal 150 karakter.',
            'age_range.string' => 'Rentang usia harus berupa teks.',
            'age_range.max' => 'Rentang usia maksimal 20 karakter.',
            'location.string' => 'Lokasi harus berupa teks.',
            'location.max' => 'Lokasi maksimal 150 karakter.',
        ];
    }
}
