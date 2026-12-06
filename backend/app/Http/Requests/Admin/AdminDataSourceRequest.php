<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminDataSourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $dataSourceId = $this->route('dataSource');
        $isUpdate = (bool) $dataSourceId;

        return [
            'code' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'string',
                    'max:60',
                    Rule::unique('data_sources', 'code')->ignore($dataSourceId),
                ]
            ),
            'name' => ['required', 'string', 'max:255'],
            'type' => [
                'required',
                'string',
                Rule::in(['government', 'job_board', 'company', 'survey', 'other']),
            ],
            'url' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'verification_status' => [
                'nullable',
                'string',
                Rule::in(['pending', 'verified', 'rejected', 'expired']),
            ],
            'verified_by' => ['nullable', 'integer', 'exists:users,id'],
            'verified_at' => ['nullable', 'date'],
            'access_date' => ['nullable', 'date'],
            'metadata' => ['nullable', 'array'],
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
            'type.required' => 'Tipe sumber wajib diisi.',
            'type.string' => 'Tipe sumber harus berupa teks.',
            'type.in' => 'Tipe sumber tidak valid.',
            'url.string' => 'URL harus berupa teks.',
            'url.max' => 'URL maksimal 500 karakter.',
            'description.string' => 'Deskripsi harus berupa teks.',
            'verification_status.string' => 'Status verifikasi harus berupa teks.',
            'verification_status.in' => 'Status verifikasi tidak valid.',
            'verified_by.integer' => 'Verifikator harus berupa angka.',
            'verified_by.exists' => 'Verifikator tidak ditemukan.',
            'verified_at.date' => 'Tanggal verifikasi harus berupa tanggal.',
            'access_date.date' => 'Tanggal akses harus berupa tanggal.',
            'metadata.array' => 'Metadata harus berupa array.',
        ];
    }
}
