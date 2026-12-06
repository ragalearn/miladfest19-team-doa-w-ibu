<?php

namespace App\Http\Requests\Be02;

use App\Models\Occupation;

class StoreReadinessAnalysisRequest extends Be02FormRequest
{
    public function rules(): array
    {
        return [
            'occupation_id' => 'required|integer|exists:occupations,id',
            'source_run_id' => 'nullable|integer|exists:career_matching_runs,id',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $occupationId = $this->validated('occupation_id') ?? $this->input('occupation_id');
            $occ = Occupation::where('id', $occupationId)
                ->where('publication_status', config('careerpath.published_status'))
                ->first();

            if (! $occ) {
                $validator->errors()->add('occupation_id', 'Profesi tidak ditemukan atau belum dipublikasikan.');
            }

            $sourceRunId = $this->input('source_run_id');
            if ($sourceRunId) {
                $run = \App\Models\CareerMatchingRun::where('user_id', $this->user()->id)
                    ->find($sourceRunId);
                if (! $run) {
                    $validator->errors()->add('source_run_id', 'Matching run tidak ditemukan atau bukan milik Anda.');
                }
            }
        });
    }
}
