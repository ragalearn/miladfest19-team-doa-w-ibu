<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\CareerExplorationResult;
use App\Models\CareerExplorationSession;
use App\Models\Occupation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** BE02-01 | Eksplorasi karier: filter + hasil tanpa skor personal. Hanya profesi Published. */
class ExplorationController extends Controller
{
    use BE02ApiResponse;

    public function store(Request $request)
    {
        $filters = $request->validate([
            'q' => 'nullable|string|max:100',
            'group_id' => 'nullable|integer|exists:occupation_groups,id',
        ]);

        return DB::transaction(function () use ($request, $filters) {
            $session = CareerExplorationSession::create([
                'user_id' => $request->user()->id,
                'filters_snapshot' => $filters,
            ]);
            $q = Occupation::query()->where('status', config('careerpath.published_status'));
            if (! empty($filters['q'])) { $q->where('name', 'like', '%'.$filters['q'].'%'); }
            if (! empty($filters['group_id'])) { $q->where('group_id', $filters['group_id']); }

            foreach ($q->orderBy('name')->limit(50)->get(['id', 'name', 'slug']) as $i => $occ) {
                CareerExplorationResult::create(['session_id' => $session->id, 'occupation_id' => $occ->id, 'rank_order' => $i + 1]);
            }

            return $this->created($session->load('results.occupation:id,name,slug'));
        });
    }

    public function show(Request $request, int $id)
    {
        $session = CareerExplorationSession::where('user_id', $request->user()->id)->findOrFail($id);

        return $this->ok($session->load('results.occupation:id,name,slug'));
    }
}
