<?php

namespace App\Services;

use App\Models\AnalysisSnapshot;
use App\Models\Occupation;
use App\Models\SkillGapAnalysis;
use App\Models\SkillGapResult;
use App\Models\User;
use App\Models\UserSkill;
use Illuminate\Support\Facades\DB;

/**
 * Status ditentukan backend: met | gap | unknown. NULL (unknown) tidak pernah dianggap 0.
 */
class SkillGapService
{
    public function analyze(User $user, Occupation $occupation, ?int $matchingResultId = null): SkillGapAnalysis
    {
        $version = config('careerpath.matching.algorithm_version');
        $userSkills = UserSkill::where('user_id', $user->id)->get()->keyBy('skill_id');
        $reqs = $occupation->occupationSkills()->get();

        return DB::transaction(function () use ($user, $occupation, $matchingResultId, $version, $userSkills, $reqs) {
            $analysis = SkillGapAnalysis::create([
                'user_id' => $user->id,
                'occupation_id' => $occupation->id,
                'matching_result_id' => $matchingResultId,
                'algorithm_version' => $version,
            ]);

            $rows = [];
            foreach ($reqs as $r) {
                $cur = optional($userSkills->get($r->skill_id))->current_level;
                $target = (int) $r->target_level;
                if ($cur === null) {
                    $status = 'unknown'; $gap = null;
                } elseif ($cur >= $target) {
                    $status = 'met'; $gap = 0;
                } else {
                    $status = 'gap'; $gap = $target - $cur;
                }
                $rows[] = SkillGapResult::create([
                    'analysis_id' => $analysis->id,
                    'skill_id' => $r->skill_id,
                    'current_level' => $cur,
                    'target_level' => $target,
                    'requirement_type' => $r->requirement_type,
                    'gap_value' => $gap,
                    'status' => $status,
                ])->toArray();
            }

            AnalysisSnapshot::create([
                'skill_gap_analysis_id' => $analysis->id,
                'algorithm_version' => $version,
                'payload' => ['occupation_id' => $occupation->id, 'results' => $rows],
            ]);

            return $analysis->load('results');
        });
    }
}
