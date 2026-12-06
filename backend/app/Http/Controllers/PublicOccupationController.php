<?php

namespace App\Http\Controllers;

use App\Models\Occupation;
use App\Models\OccupationEducation;
use App\Models\OccupationWorkplace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicOccupationController extends Controller
{
    /** GET /public/occupations — daftar profesi published dengan pencarian dan filter. */
    public function index(Request $request): JsonResponse
    {
        $perPageRaw = $request->query('per_page', 20);
        if (! filter_var($perPageRaw, FILTER_VALIDATE_INT) || (int) $perPageRaw < 1 || (int) $perPageRaw > 100) {
            return response()->json([
                'data' => null,
                'message' => 'Nilai per_page tidak valid.',
                'errors' => ['per_page' => ['per_page harus antara 1 dan 100.']],
                'request_id' => $request->attributes->get('request_id'),
            ], 422);
        }
        $perPage = (int) $perPageRaw;

        $pageRaw = $request->query('page', 1);
        if (! filter_var($pageRaw, FILTER_VALIDATE_INT) || (int) $pageRaw < 1) {
            return response()->json([
                'data' => null,
                'message' => 'Nilai halaman tidak valid.',
                'errors' => ['page' => ['Halaman minimal 1.']],
                'request_id' => $request->attributes->get('request_id'),
            ], 422);
        }
        $page = (int) $pageRaw;

        $query = Occupation::query()
            ->where('publication_status', config('careerpath.published_status'))
            ->with(['group.subcategory.category', 'skills:id,name']);

        $search = $request->query('search');
        if ($search !== null && $search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('code', 'like', '%' . $search . '%');
            });
        }

        $categoryId = $request->query('category_id');
        if ($categoryId !== null && $categoryId !== '') {
            $query->whereHas('group.subcategory.category', fn ($q) => $q->where('id', $categoryId));
        }

        $subcategoryId = $request->query('subcategory_id');
        if ($subcategoryId !== null && $subcategoryId !== '') {
            $query->whereHas('group.subcategory', fn ($q) => $q->where('id', $subcategoryId));
        }

        $groupId = $request->query('group_id');
        if ($groupId !== null && $groupId !== '') {
            $query->where('group_id', $groupId);
        }

        $paginator = $query->orderBy('name')->forPage($page, $perPage)->get();
        $total = clone $query;
        $totalCount = $total->count();

        $data = $paginator->map(fn ($occ) => [
            'id' => $occ->id,
            'code' => $occ->code,
            'slug' => $occ->slug,
            'name' => $occ->name,
            'summary' => $occ->summary,
            'group_id' => $occ->group_id,
            'group_name' => $occ->group->name ?? null,
            'subcategory_id' => $occ->group->subcategory_id ?? null,
            'subcategory_name' => $occ->group->subcategory->name ?? null,
            'category_id' => $occ->group->subcategory->category_id ?? null,
            'category_name' => $occ->group->subcategory->category->name ?? null,
            'skills' => $occ->skills->map(fn ($s) => ['id' => $s->id, 'code' => $s->code, 'name' => $s->name]),
        ])->values()->all();

        return response()->json([
            'data' => $data,
            'message' => 'Daftar profesi berhasil diambil',
            'meta' => [
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $totalCount,
                'last_page' => (int) ceil($totalCount / $perPage),
            ],
            'request_id' => $request->attributes->get('request_id'),
        ]);
    }

    /** GET /public/occupations/{slug} — detail profesi berdasarkan slug. */
    public function showBySlug(Request $request, string $slug): JsonResponse
    {
        $occ = Occupation::where('slug', $slug)
            ->where('publication_status', config('careerpath.published_status'))
            ->with(['group.subcategory.category', 'skills:id,name'])
            ->firstOrFail();

        return response()->json([
            'data' => [
                'id' => $occ->id,
                'code' => $occ->code,
                'slug' => $occ->slug,
                'name' => $occ->name,
                'summary' => $occ->summary,
                'group_id' => $occ->group_id,
                'group_name' => $occ->group->name ?? null,
                'subcategory_id' => $occ->group->subcategory_id ?? null,
                'subcategory_name' => $occ->group->subcategory->name ?? null,
                'category_id' => $occ->group->subcategory->category_id ?? null,
                'category_name' => $occ->group->subcategory->category->name ?? null,
                'skills' => $occ->skills->map(fn ($s) => ['id' => $s->id, 'code' => $s->code, 'name' => $s->name]),
            ],
            'message' => 'Detail profesi berhasil diambil',
            'meta' => null,
            'request_id' => $request->attributes->get('request_id'),
        ]);
    }

    /** GET /occupations/{id}/education-paths — jalur pendidikan published. */
    public function educationPaths(Request $request, int $occupationId): JsonResponse
    {
        $published = config('careerpath.published_status');

        $occupationExists = Occupation::where('id', $occupationId)
            ->where('publication_status', $published)
            ->exists();

        if (! $occupationExists) {
            return response()->json([
                'data' => null,
                'message' => 'Profesi tidak ditemukan.',
                'errors' => (object) [],
                'request_id' => $request->attributes->get('request_id'),
            ], 404);
        }

        $paths = OccupationEducation::where('occupation_id', $occupationId)
            ->whereHas('educationProgram', fn ($q) => $q->where('publication_status', $published))
            ->with([
                'educationProgram:id,code,level,field,program_name,description',
                'source:id,code,name,verified_at',
            ])
            ->orderBy('id')
            ->get()
            ->map(fn ($path) => [
                'id' => $path->id,
                'education_program_id' => $path->education_program_id,
                'program_name' => $path->educationProgram?->program_name,
                'level' => $path->educationProgram?->level,
                'field' => $path->educationProgram?->field,
                'relationship_type' => $this->normalizeRelationshipType($path->relationship_type),
                'is_mandatory' => (bool) $path->is_mandatory,
                'description' => $path->educationProgram?->description,
                'rationale' => $path->rationale,
                'source_name' => $path->source?->name,
                'verified_at' => $path->source?->verified_at,
            ])->values()->all();

        return response()->json([
            'data' => $paths,
            'message' => 'Jalur pendidikan profesi berhasil diambil',
            'meta' => (object) [],
            'request_id' => $request->attributes->get('request_id'),
        ]);
    }

    /** GET /occupations/{id}/workplaces — rekomendasi tempat kerja published. */
    public function workplaces(Request $request, int $occupationId): JsonResponse
    {
        $published = config('careerpath.published_status');

        $occupationExists = Occupation::where('id', $occupationId)
            ->where('publication_status', $published)
            ->exists();

        if (! $occupationExists) {
            return response()->json([
                'data' => null,
                'message' => 'Profesi tidak ditemukan.',
                'errors' => (object) [],
                'request_id' => $request->attributes->get('request_id'),
            ], 404);
        }

        $workplaces = OccupationWorkplace::where('occupation_id', $occupationId)
            ->whereHas('workplaceType', fn ($q) => $q->where('publication_status', $published))
            ->whereHas('workplaceType.industry', fn ($q) => $q->where('publication_status', $published))
            ->with([
                'workplaceType:id,industry_id,code,name',
                'workplaceType.industry:id,code,name',
                'source:id,code,name,verified_at',
            ])
            ->orderBy('id')
            ->get()
            ->map(fn ($workplace) => [
                'id' => $workplace->id,
                'industry_id' => $workplace->workplaceType?->industry_id,
                'industry' => $workplace->workplaceType?->industry?->name,
                'workplace_type_id' => $workplace->workplace_type_id,
                'workplace_type' => $workplace->workplaceType?->name,
                'relevance_reason' => $workplace->relevance_reason,
                'typical_activities' => $this->splitActivities($workplace->activity_example),
                'source_name' => $workplace->source?->name,
                'verified_at' => $workplace->source?->verified_at,
            ])->values()->all();

        return response()->json([
            'data' => $workplaces,
            'message' => 'Rekomendasi tempat kerja berhasil diambil',
            'meta' => (object) [],
            'request_id' => $request->attributes->get('request_id'),
        ]);
    }

    private function normalizeRelationshipType(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return ucfirst(strtolower($value));
    }

    /**
     * @return array<int, string>
     */
    private function splitActivities(?string $value): array
    {
        if ($value === null || trim($value) === '') {
            return [];
        }

        $parts = preg_split('/[\r\n;]+/', $value) ?: [];

        return array_values(array_filter(array_map('trim', $parts), fn ($item) => $item !== ''));
    }
}
