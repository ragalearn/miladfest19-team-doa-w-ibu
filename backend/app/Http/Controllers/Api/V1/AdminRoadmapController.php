<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Be02\AdminRoadmapRequest;
use App\Http\Requests\Be02\AdminStageRequest;
use App\Models\CareerRoadmap;
use App\Models\RoadmapStage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * BE02-ADMIN | CRUD template roadmap + tahap (stages).
 * Aturan: roadmap tanpa tahap tidak boleh berstatus published; template yang sudah dipakai user (atau tahap yang
 * sudah punya progres) tidak boleh dihapus (409) — gunakan status archived.
 */
class AdminRoadmapController extends Controller
{
    use BE02ApiResponse;

    private function published(): string
    {
        return config('careerpath.published_status');
    }

    private function loadFull(CareerRoadmap $r): CareerRoadmap
    {
        return $r->load(['stages' => fn ($q) => $q->orderBy('sequence_order'), 'stages.skills:id,name', 'stages.resources']);
    }

    public function index(Request $request)
    {
        $q = CareerRoadmap::query();
        if ($request->filled('occupation_id')) { $q->where('occupation_id', (int) $request->query('occupation_id')); }
        if ($request->filled('publication_status')) { $q->where('publication_status', $request->query('publication_status')); }

        return $this->paginated($q->orderBy('id'), $request);
    }

    public function store(AdminRoadmapRequest $request)
    {
        $data = $request->validated();
        if (($data['publication_status'] ?? 'draft') === $this->published()) {
            return $this->fail('Roadmap tanpa tahap tidak boleh dipublikasikan', 422, ['code' => 'roadmap_has_no_stages']);
        }

        return $this->created($this->loadFull(CareerRoadmap::create($data)->fresh()));
    }

    public function show(int $id)
    {
        return $this->ok($this->loadFull(CareerRoadmap::findOrFail($id)));
    }

    public function update(AdminRoadmapRequest $request, int $id)
    {
        $row = CareerRoadmap::findOrFail($id);
        $data = $request->validated();
        if (($data['publication_status'] ?? null) === $this->published() && $row->stages()->count() === 0) {
            return $this->fail('Roadmap tanpa tahap tidak boleh dipublikasikan', 422, ['code' => 'roadmap_has_no_stages']);
        }
        $row->update($data);

        return $this->ok($this->loadFull($row->fresh()), 'Roadmap diperbarui');
    }

    public function destroy(int $id)
    {
        $row = CareerRoadmap::findOrFail($id);
        if (DB::table('user_roadmaps')->where('roadmap_id', $row->id)->exists()) {
            return $this->fail('Roadmap sudah dipakai pengguna; ubah status menjadi archived', 409);
        }
        $row->delete(); // tahap ikut terhapus (cascade)

        return $this->ok(null, 'Roadmap dihapus');
    }

    // ---------- Tahap ----------

    public function storeStage(AdminStageRequest $request, int $id)
    {
        $roadmap = CareerRoadmap::findOrFail($id);
        $data = $request->validated();

        return DB::transaction(function () use ($roadmap, $data) {
            $stage = RoadmapStage::create(collect($data)->except(['skill_ids', 'resource_ids'])->all() + ['roadmap_id' => $roadmap->id]);
            if (array_key_exists('skill_ids', $data)) { $stage->skills()->sync($data['skill_ids']); }
            if (array_key_exists('resource_ids', $data)) { $stage->resources()->sync($data['resource_ids']); }

            return $this->created($stage->fresh()->load('skills:id,name', 'resources'), 'Tahap dibuat');
        });
    }

    public function updateStage(AdminStageRequest $request, int $id, int $stageId)
    {
        $stage = RoadmapStage::where('roadmap_id', $id)->findOrFail($stageId);
        $data = $request->validated();

        return DB::transaction(function () use ($stage, $data) {
            $stage->update(collect($data)->except(['skill_ids', 'resource_ids'])->all());
            if (array_key_exists('skill_ids', $data)) { $stage->skills()->sync($data['skill_ids']); }
            if (array_key_exists('resource_ids', $data)) { $stage->resources()->sync($data['resource_ids']); }

            return $this->ok($stage->fresh()->load('skills:id,name', 'resources'), 'Tahap diperbarui');
        });
    }

    public function destroyStage(int $id, int $stageId)
    {
        $roadmap = CareerRoadmap::findOrFail($id);
        $stage = RoadmapStage::where('roadmap_id', $roadmap->id)->findOrFail($stageId);
        if (DB::table('roadmap_progress')->where('stage_id', $stage->id)->exists()) {
            return $this->fail('Tahap sudah punya progres pengguna dan tidak bisa dihapus', 409);
        }
        if ($roadmap->publication_status === $this->published() && $roadmap->stages()->count() <= 1) {
            return $this->fail('Roadmap published harus punya minimal satu tahap; ubah status dulu', 409);
        }
        $stage->delete();

        return $this->ok(null, 'Tahap dihapus');
    }
}
