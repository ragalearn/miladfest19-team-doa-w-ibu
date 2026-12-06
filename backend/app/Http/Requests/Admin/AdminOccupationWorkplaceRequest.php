<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;

#[FailOnUnknownFields]
class AdminOccupationWorkplaceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $workplaceId = $this->route('occupationWorkplace');
        $isUpdate = (bool) $workplaceId;

        return [
            'occupation_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:occupations,id',
                ]
            ),
            'workplace_type_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:workplace_types,id',
                ]
            ),
            'relevance_reason' => ['nullable', 'string'],
            'activity_example' => ['nullable', 'string'],
            'source_id' => [
                'nullable',
                'integer',
                'exists:data_sources,id',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'occupation_id.required' => 'Profesi wajib diisi.',
            'occupation_id.integer' => 'Profesi harus berupa angka.',
            'occupation_id.exists' => 'Profesi tidak ditemukan.',
            'workplace_type_id.required' => 'Tipe tempat kerja wajib diisi.',
            'workplace_type_id.integer' => 'Tipe tempat kerja harus berupa angka.',
            'workplace_type_id.exists' => 'Tipe tempat kerja tidak ditemukan.',
            'relevance_reason.string' => 'Alasan relevansi harus berupa teks.',
            'activity_example.string' => 'Contoh aktivitas harus berupa teks.',
            'source_id.integer' => 'Sumber harus berupa angka.',
            'source_id.exists' => 'Sumber tidak ditemukan.',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $workplaceId = $this->route('occupationWorkplace');
            $model = $workplaceId ? \App\Models\OccupationWorkplace::find($workplaceId) : null;

            $occupationId = $this->input('occupation_id', $model?->occupation_id);
            $workplaceTypeId = $this->input('workplace_type_id', $model?->workplace_type_id);

            if (! $occupationId || ! $workplaceTypeId) {
                return;
            }

            $query = \App\Models\OccupationWorkplace::where('occupation_id', $occupationId)
                ->where('workplace_type_id', $workplaceTypeId);

            if ($workplaceId) {
                $query->where('id', '!=', $workplaceId);
            }

            if ($query->exists()) {
                $validator->errors()->add(
                    'occupation_id',
                    'Kombinasi profesi dan tipe tempat kerja sudah ada.'
                );
            }
        });
    }
}
