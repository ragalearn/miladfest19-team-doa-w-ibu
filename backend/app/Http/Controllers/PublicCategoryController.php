<?php

namespace App\Http\Controllers;

use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicCategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPageRaw = $request->query('per_page', 20);
        if (! filter_var($perPageRaw, FILTER_VALIDATE_INT) || (int) $perPageRaw < 1 || (int) $perPageRaw > 100) {
            return response()->json([
                'data' => null,
                'message' => 'Nilai per_page tidak valid.',
                'errors' => [
                    'per_page' => ['per_page harus antara 1 dan 100.'],
                ],
                'request_id' => $request->attributes->get('request_id'),
            ], 422);
        }

        $perPage = (int) $perPageRaw;

        $pageRaw = $request->query('page', 1);
        if (! filter_var($pageRaw, FILTER_VALIDATE_INT) || (int) $pageRaw < 1) {
            return response()->json([
                'data' => null,
                'message' => 'Nilai halaman tidak valid.',
                'errors' => [
                    'page' => ['Halaman minimal 1.'],
                ],
                'request_id' => $request->attributes->get('request_id'),
            ], 422);
        }

        $page = (int) $pageRaw;

        $query = OccupationCategory::query()
            ->where('publication_status', 'published')
            ->withCount([
                'subcategories as child_count' => function ($q) {
                    $q->where('publication_status', 'published');
                },
            ]);

        $search = $request->query('search');
        if ($search !== null && $search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('code', 'like', '%' . $search . '%');
            });
        }

        $paginator = $query->orderBy('code')
            ->forPage($page, $perPage)
            ->get();

        $total = clone $query;
        $totalCount = $total->count();

        $data = $paginator->map(function ($category) {
            return [
                'id' => $category->id,
                'code' => $category->code,
                'name' => $category->name,
                'description' => $category->description,
                'child_count' => $category->child_count,
            ];
        })->values()->all();

        return response()->json([
            'data' => $data,
            'message' => 'Daftar kategori berhasil diambil',
            'meta' => [
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $totalCount,
                'last_page' => (int) ceil($totalCount / $perPage),
            ],
            'request_id' => $request->attributes->get('request_id'),
        ]);
    }

    /** GET /public/categories/{category}/children — subcategories published di bawah kategori. */
    public function children(Request $request, int $categoryId): JsonResponse
    {
        $category = OccupationCategory::where('id', $categoryId)
            ->where('publication_status', 'published')
            ->firstOrFail();

        $subcategories = OccupationSubcategory::where('category_id', $categoryId)
            ->where('publication_status', 'published')
            ->orderBy('code')
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'code' => $s->code,
                'name' => $s->name,
                'category_id' => $s->category_id,
            ])->values()->all();

        return response()->json([
            'data' => $subcategories,
            'message' => 'Daftar subkategori berhasil diambil',
            'meta' => ['current_page' => 1, 'per_page' => count($subcategories), 'total' => count($subcategories), 'last_page' => 1],
            'request_id' => $request->attributes->get('request_id'),
        ]);
    }

    /** GET /public/subcategories/{subcategory}/groups — occupation groups published di bawah subkategori. */
    public function groups(Request $request, int $subcategoryId): JsonResponse
    {
        $subcategory = OccupationSubcategory::where('id', $subcategoryId)
            ->where('publication_status', 'published')
            ->firstOrFail();

        $groups = OccupationGroup::where('subcategory_id', $subcategoryId)
            ->where('publication_status', 'published')
            ->orderBy('code')
            ->get()
            ->map(fn ($g) => [
                'id' => $g->id,
                'code' => $g->code,
                'name' => $g->name,
                'subcategory_id' => $g->subcategory_id,
            ])->values()->all();

        return response()->json([
            'data' => $groups,
            'message' => 'Daftar kelompok profesi berhasil diambil',
            'meta' => ['current_page' => 1, 'per_page' => count($groups), 'total' => count($groups), 'last_page' => 1],
            'request_id' => $request->attributes->get('request_id'),
        ]);
    }
}
