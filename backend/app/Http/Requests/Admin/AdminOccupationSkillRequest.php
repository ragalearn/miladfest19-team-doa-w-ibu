<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class AdminOccupationSkillRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $occupationSkillId = $this->route('occupationSkill');
        $isUpdate = (bool) $occupationSkillId;

        return [
            'occupation_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:occupations,id',
                ]
            ),
            'skill_id' => array_merge(
                $isUpdate ? ['sometimes'] : ['required'],
                [
                    'integer',
                    'exists:skills,id',
                ]
            ),
            'requirement_type' => [
                'nullable',
                'string',
                Rule::in(['required', 'recommended']),
            ],
            'target_level' => [
                'nullable',
                'integer',
                'min:1',
            ],
            'priority' => [
                'nullable',
                'integer',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'occupation_id.required' => 'Profesi wajib diisi.',
            'occupation_id.integer' => 'Profesi harus berupa angka.',
            'occupation_id.exists' => 'Profesi tidak ditemukan.',
            'skill_id.required' => 'Keterampilan wajib diisi.',
            'skill_id.integer' => 'Keterampilan harus berupa angka.',
            'skill_id.exists' => 'Keterampilan tidak ditemukan.',
            'requirement_type.in' => 'Tipe kebutuhan tidak valid.',
            'target_level.integer' => 'Tingkat target harus berupa angka.',
            'target_level.min' => 'Tingkat target minimal 1.',
            'priority.integer' => 'Prioritas harus berupa angka.',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $occupationId = $this->input('occupation_id');
            $skillId = $this->input('skill_id');
            $occupationSkillId = $this->route('occupationSkill');

            if (! $occupationId || ! $skillId) {
                return;
            }

            $query = \App\Models\OccupationSkill::where('occupation_id', $occupationId)
                ->where('skill_id', $skillId);

            if ($occupationSkillId) {
                $query->where('id', '!=', $occupationSkillId);
            }

            if ($query->exists()) {
                $validator->errors()->add(
                    'occupation_id',
                    'Kombinasi profesi dan keterampilan sudah ada.'
                );
            }
        });
    }
}
