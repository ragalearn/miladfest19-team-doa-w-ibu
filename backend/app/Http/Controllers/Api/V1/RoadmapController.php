<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\CareerRoadmap;
use App\Models\RoadmapProgress;
use App\Models\UserRoadmap;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** BE02-04 | Template roadmap (read-only untuk user) + roadmap personal + progress. */
class RoadmapController extends Controller
{
    use BE02ApiResponse;

    public function templates(Request $request)
    {
        $q = CareerRoadmap::where('publication_status', config('careerpath.published_status'));
        if ($request->filled('occupation_id')) { $q->where('occupation_id', (int) $request->query('occupation_id')); }

        return $this->ok($q->get(['id', 'occupation_id', 'title', 'description']));
    }

    public function template(int $id)
    {
        $r = CareerRoadmap::where('publication_status', config('careerpath.published_status'))->findOrFail($id);

        return $this->ok($r->load(['stages' => fn ($q) => $q->orderBy('sequence_order'), 'stages.skills:id,name', 'stages.resources']));
    }

    public function start(Request $request)
    {
        $data = $request->validate([
            'roadmap_id' => 'required|integer|exists:career_roadmaps,id',
            'matching_run_id' => 'nullable|integer|exists:career_matching_runs,id',
        ]);
        $uid = $request->user()->id;
        $tpl = CareerRoadmap::where('publication_status', config('careerpath.published_status'))->findOrFail($data['roadmap_id']);
        if (! empty($data['matching_run_id'])) { // ownership
            \App\Models\CareerMatchingRun::where('user_id', $uid)->findOrFail($data['matching_run_id']);
        }

        return DB::transaction(function () use ($uid, $tpl, $data) {
            $ur = UserRoadmap::create(['user_id' => $uid, 'roadmap_id' => $tpl->id, 'matching_run_id' => $data['matching_run_id'] ?? null]);
            foreach ($tpl->stages as $st) {
                RoadmapProgress::create(['user_roadmap_id' => $ur->id, 'stage_id' => $st->id, 'status' => 'not_started', 'updated_at' => now()]);
            }

            return $this->created($ur->load('progress.stage'), 'Roadmap dimulai');
        });
    }

    public function mine(Request $request)
    {
        return $this->ok(UserRoadmap::where('user_id', $request->user()->id)->with('roadmap:id,title,occupation_id')->latest('id')->get());
    }

    public function showMine(Request $request, int $id)
    {
        $ur = UserRoadmap::where('user_id', $request->user()->id)->findOrFail($id);

        return $this->ok($ur->load('roadmap', 'progress.stage'));
    }

    public function updateProgress(Request $request, int $id, int $stageId)
    {
        $data = $request->validate(['status' => ['required', Rule::in(['not_started', 'in_progress', 'done'])]]);
        $ur = UserRoadmap::where('user_id', $request->user()->id)->findOrFail($id); // ownership
        $p = RoadmapProgress::where('user_roadmap_id', $ur->id)->where('stage_id', $stageId)->firstOrFail();
        $p->update(['status' => $data['status']]);

        return $this->ok($p, 'Progres diperbarui');
    }
}
