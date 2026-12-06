<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminOccupationEducationRequest extends FormRequest
{
    private const RELATIONSHIP_TYPES = ['Formal', 'Relevant', 'Alternative'];

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (! $this->has('relationship_type') || ! is_string($this->input('relationship_type'))) {
            return;
        }

        $normalized = ucfirst(strtolower(trim($this->input('relationship_type'))));

        if (in_array($normalized, self::RELATIONSHIP_TYPES, true)) {
            $this->merge(['relationship_type' => $normalized]);
        }
    }

    public function rules(): array
    {
        $educationId = $this->route('occupationEducation');
        $isUpdate = (bool) $educationId;

        return [
            'occupation_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:occupations,id',
                ]
            ),
            'education_program_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:education_programs,id',
                ]
            ),
            'relationship_type' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                ['string', Rule::in(self::RELATIONSHIP_TYPES)]
            ),
            'is_mandatory' => ['nullable', 'boolean'],
            'rationale' => ['nullable', 'string'],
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
            'education_program_id.required' => 'Program pendidikan wajib diisi.',
            'education_program_id.integer' => 'Program pendidikan harus berupa angka.',
            'education_program_id.exists' => 'Program pendidikan tidak ditemukan.',
            'relationship_type.required' => 'Tipe relasi wajib diisi.',
            'relationship_type.in' => 'Tipe relasi harus Formal, Relevant, atau Alternative.',
            'is_mandatory.boolean' => 'Wajib harus bernilai boolean.',
            'rationale.string' => 'Rationale harus berupa teks.',
            'source_id.integer' => 'Sumber harus berupa angka.',
            'source_id.exists' => 'Sumber tidak ditemukan.',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $educationId = $this->route('occupationEducation');
            $model = $educationId ? \App\Models\OccupationEducation::find($educationId) : null;

            $occupationId = $this->input('occupation_id', $model?->occupation_id);
            $educationProgramId = $this->input('education_program_id', $model?->education_program_id);

            if (! $occupationId || ! $educationProgramId) {
                return;
            }

            $query = \App\Models\OccupationEducation::where('occupation_id', $occupationId)
                ->where('education_program_id', $educationProgramId);

            if ($educationId) {
                $query->where('id', '!=', $educationId);
            }

            if ($query->exists()) {
                $validator->errors()->add(
                    'occupation_id',
                    'Kombinasi profesi dan program pendidikan sudah ada.'
                );
            }
        });
    }
}
