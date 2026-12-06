<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Be02\AdminLearningResourceRequest;
use App\Models\LearningResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** BE02-ADMIN | CRUD sumber belajar (semua status). Resource yang dipakai tahap roadmap tidak bisa dihapus (409). */
class AdminLearningResourceController extends Controller
{
    use BE02ApiResponse;

    public function index(Request $request)
    {
        $q = LearningResource::query();
        if ($request->filled('skill_id')) { $q->where('skill_id', (int) $request->query('skill_id')); }
        if ($request->filled('publication_status')) { $q->where('publication_status', $request->query('publication_status')); }

        return $this->paginated($q->orderBy('id'), $request);
    }

    public function store(AdminLearningResourceRequest $request)
    {
        $row = LearningResource::create($request->validated());

        return $this->created($row->fresh());
    }

    public function show(int $id)
    {
        return $this->ok(LearningResource::findOrFail($id));
    }

    public function update(AdminLearningResourceRequest $request, int $id)
    {
        $row = LearningResource::findOrFail($id);
        $row->update($request->validated());

        return $this->ok($row->fresh(), 'Sumber belajar diperbarui');
    }

    public function destroy(int $id)
    {
        $row = LearningResource::findOrFail($id);
        if (DB::table('roadmap_stage_resources')->where('resource_id', $row->id)->exists()) {
            return $this->fail('Sumber belajar masih dipakai tahap roadmap; ubah status menjadi archived', 409);
        }
        $row->delete();

        return $this->ok(null, 'Sumber belajar dihapus');
    }
}
