<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Be02\AdminGuideRequest;
use App\Models\SkillDevelopmentGuide;
use Illuminate\Http\Request;

/** BE02-ADMIN | CRUD panduan pengembangan skill (semua status). Dilindungi Be02AdminOnly. */
class AdminGuideController extends Controller
{
    use BE02ApiResponse;

    public function index(Request $request)
    {
        $q = SkillDevelopmentGuide::query();
        if ($request->filled('skill_id')) { $q->where('skill_id', (int) $request->query('skill_id')); }
        if ($request->filled('publication_status')) { $q->where('publication_status', $request->query('publication_status')); }

        return $this->paginated($q->orderBy('skill_id')->orderBy('sequence_order')->orderBy('id'), $request);
    }

    public function store(AdminGuideRequest $request)
    {
        $row = SkillDevelopmentGuide::create($request->validated());

        return $this->created($row->fresh());
    }

    public function show(int $id)
    {
        return $this->ok(SkillDevelopmentGuide::findOrFail($id));
    }

    public function update(AdminGuideRequest $request, int $id)
    {
        $row = SkillDevelopmentGuide::findOrFail($id);
        $row->update($request->validated());

        return $this->ok($row->fresh(), 'Panduan diperbarui');
    }

    public function destroy(int $id)
    {
        SkillDevelopmentGuide::findOrFail($id)->delete();

        return $this->ok(null, 'Panduan dihapus');
    }
}
