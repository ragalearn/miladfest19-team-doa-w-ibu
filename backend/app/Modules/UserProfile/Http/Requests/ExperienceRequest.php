<?php

namespace App\Modules\UserProfile\Http\Requests;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;

#[FailOnUnknownFields]
class ExperienceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'experience_type' => [
                'required',
                'string',
                'max:30',
            ],
            'title' => [
                'required',
                'string',
                'max:200',
            ],
            'description' => [
                'nullable',
                'string',
            ],
            'started_at' => [
                'nullable',
                'date',
            ],
            'ended_at' => [
                'nullable',
                'date',
                'after_or_equal:started_at',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'experience_type.required' => 'Tipe pengalaman wajib diisi.',
            'experience_type.string' => 'Tipe pengalaman harus berupa teks.',
            'experience_type.max' => 'Tipe pengalaman maksimal 30 karakter.',
            'title.required' => 'Judul wajib diisi.',
            'title.string' => 'Judul harus berupa teks.',
            'title.max' => 'Judul maksimal 200 karakter.',
            'description.string' => 'Deskripsi harus berupa teks.',
            'started_at.date' => 'Tanggal mulai harus berupa tanggal yang valid.',
            'ended_at.date' => 'Tanggal selesai harus berupa tanggal yang valid.',
            'ended_at.after_or_equal' => 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
        ];
    }
}
