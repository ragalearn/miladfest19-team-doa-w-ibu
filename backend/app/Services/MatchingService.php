<?php

namespace App\Services;

use App\Models\AnalysisSnapshot;
use App\Models\CareerMatchingResult;
use App\Models\CareerMatchingRun;
use App\Models\Occupation;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Matching dihitung di backend. Bobot/ambang dibaca dari config/careerpath.php (PROVISIONAL, API-OD-05).
 * Level skill NULL = unknown: TIDAK dihitung sebagai 0 dan dilaporkan terpisah.
 */
class MatchingService
{
    public function run(User $user): CareerMatchingRun
    {
        $cfg = config('careerpath.matching');
        $version = $cfg['algorithm_version'];

        $userSkills = \App\Models\UserSkill::where('user_id', $user->id)->get()->keyBy('skill_id');
        $knownCount = $userSkills->filter(fn ($s) => $s->current_level !== null)->count();
        $interestIds = \App\Models\UserInterest::where('user_id', $user->id)
            ->whereNotNull('occupation_id')->pluck('occupation_id')->all();

        $input = [
            'skills' => $userSkills->map(fn ($s) => ['skill_id' => $s->skill_id, 'level' => $s->current_level])->values()->all(),
            'interest_occupation_ids' => $interestIds,
            'weights' => $cfg['weights'],
            'min_known_skills' => $cfg['min_known_skills'],
        ];

        return DB::transaction(function () use ($user, $cfg, $version, $userSkills, $knownCount, $interestIds, $input) {
            if ($knownCount < $cfg['min_known_skills']) {
                $run = CareerMatchingRun::create([
                    'user_id' => $user->id,
                    'algorithm_version' => $version,
                    'input_snapshot' => $input,
                    'status' => 'insufficient_data',
                ]);
                $this->snapshot($run, $version, ['input' => $input, 'results' => []]);

                return $run;
            }

            $occupations = Occupation::query()
                ->where('publication_status', config('careerpath.published_status'))
                ->with('occupationSkills')
                ->get();

            $scored = [];
            foreach ($occupations as $occ) {
                $reqs = $occ->occupationSkills;
                if ($reqs->isEmpty()) {
                    continue;
                }
                $num = 0.0; $den = 0.0; $support = []; $gaps = []; $unknown = [];
                foreach ($reqs as $r) {
                    $w = $r->requirement_type === 'required' ? 2.0 : 1.0;
                    $target = max(1, (int) $r->target_level);
                    $us = $userSkills->get($r->skill_id);
                    if ($us === null || $us->current_level === null) {
                        $unknown[] = $r->skill_id; // tidak ikut pembilang maupun penyebut
                        continue;
                    }
                    $den += $w;
                    $num += $w * min(1.0, $us->current_level / $target);
                    if ($us->current_level >= $target) {
                        $support[] = $r->skill_id;
                    } else {
                        $gaps[] = ['skill_id' => $r->skill_id, 'current' => $us->current_level, 'target' => (int) $r->target_level];
                    }
                }
                if ($den == 0.0) {
                    continue; // tidak ada skill dikenal yang relevan
                }
                $skillScore = $num / $den;
                $interestScore = in_array($occ->id, $interestIds, true) ? 1.0 : 0.0;
                $score = round(100 * ($cfg['weights']['skill'] * $skillScore + $cfg['weights']['interest'] * $interestScore), 2);

                $scored[] = [
                    'occupation_id' => $occ->id,
                    'score' => $score,
                    'label' => $this->label($score),
                    'reasons' => [
                        'skill_component' => round($skillScore, 4),
                        'interest_match' => $interestScore === 1.0,
                        'unknown_skill_ids' => $unknown,
                    ],
                    'supporting_skills' => $support,
                    'gaps' => $gaps,
                    'requirement_status' => [
                        'required_unknown' => $reqs->where('requirement_type', 'required')->whereIn('skill_id', $unknown)->count(),
                    ],
                ];
            }

            usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);
            $scored = array_slice($scored, 0, $cfg['max_results']);

            $run = CareerMatchingRun::create([
                'user_id' => $user->id,
                'algorithm_version' => $version,
                'input_snapshot' => $input,
                'status' => 'completed',
            ]);
            foreach ($scored as $i => $row) {
                CareerMatchingResult::create([
                    'run_id' => $run->id,
                    'occupation_id' => $row['occupation_id'],
                    'rank_order' => $i + 1,
                    'score' => $row['score'],
                    'relevance_label' => $row['label'],
                    'reasons' => $row['reasons'],
                    'supporting_skills' => $row['supporting_skills'],
                    'gaps' => $row['gaps'],
                    'requirement_status' => $row['requirement_status'],
                ]);
            }
            $this->snapshot($run, $version, ['input' => $input, 'results' => $scored]);

            return $run->load('results');
        });
    }

    private function label(float $score): string
    {
        foreach (config('careerpath.matching.labels') as $l) {
            if ($score >= $l['min']) {
                return $l['label'];
            }
        }

        return 'low';
    }

    private function snapshot(CareerMatchingRun $run, string $version, array $payload): void
    {
        AnalysisSnapshot::create([
            'matching_run_id' => $run->id,
            'algorithm_version' => $version,
            'payload' => $payload,
        ]);
    }
}
