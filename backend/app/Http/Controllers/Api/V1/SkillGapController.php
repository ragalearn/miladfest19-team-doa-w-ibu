<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\Occupation;
use App\Models\SkillGapAnalysis;
use App\Services\SkillGapService;
use Illuminate\Http\Request;

/** BE02-03 | Skill gap per profesi. NULL (unknown) berbeda dari 0. */
class SkillGapController extends Controller
{
    use BE02ApiResponse;

    public function store(Request $request, SkillGapService $service)
    {
        $data = $request->validate([
            'occupation_id' => 'required|integer|exists:occupations,id',
            'matching_result_id' => 'nullable|integer|exists:career_matching_results,id',
        ]);
        if (! empty($data['matching_result_id'])) { // ownership: hasil harus dari run milik user ini
            \App\Models\CareerMatchingResult::whereHas('run', fn ($q) => $q->where('user_id', $request->user()->id))
                ->findOrFail($data['matching_result_id']);
        }
        $occ = Occupation::where('status', config('careerpath.published_status'))->findOrFail($data['occupation_id']);

        return $this->created($service->analyze($request->user(), $occ, $data['matching_result_id'] ?? null)
            ->load('results.skill:id,name'), 'Skill gap dihitung');
    }

    public function show(Request $request, int $id)
    {
        $a = SkillGapAnalysis::where('user_id', $request->user()->id)->findOrFail($id);

        return $this->ok($a->load('results.skill:id,name'));
    }
}
