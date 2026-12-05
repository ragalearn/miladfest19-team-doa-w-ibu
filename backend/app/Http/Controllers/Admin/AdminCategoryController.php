<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminCategoryRequest;
use App\Models\OccupationCategory;
use App\Modules\Shared\Http\Responses\ApiResponse;
use Illuminate\Http\Request;

class AdminCategoryController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->query('per_page', 20);
        if (! filter_var($perPage, FILTER_VALIDATE_INT) || (int) $perPage < 1 || (int) $perPage > 100) {
            return ApiResponse::error(
                'Nilai per_page tidak valid.',
                ['per_page' => ['per_page harus antara 1 dan 100.']],
                422
            );
        }

        $page = $request->query('page', 1);
        if (! filter_var($page, FILTER_VALIDATE_INT) || (int) $page < 1) {
            return ApiResponse::error(
                'Nilai halaman tidak valid.',
                ['page' => ['Halaman minimal 1.']],
                422
            );
        }

        $query = OccupationCategory::query();

        $search = $request->query('search');
        if ($search !== null && $search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('code', 'like', '%' . $search . '%');
            });
        }

        $publicationStatus = $request->query('publication_status');
        if ($publicationStatus !== null && $publicationStatus !== '') {
            $query->where('publication_status', $publicationStatus);
        }

        $paginator = $query->orderBy('code')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar kategori berhasil diambil',
            [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ]
        );
    }

    public function show(Request $request, int $id)
    {
        $category = OccupationCategory::find($id);

        if (! $category) {
            return ApiResponse::error(
                'Kategori tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $category,
            'Detail kategori berhasil diambil'
        );
    }

    public function store(AdminCategoryRequest $request)
    {
        $category = OccupationCategory::create($request->validated());

        return ApiResponse::success(
            $category,
            'Kategori berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminCategoryRequest $request, int $id)
    {
        $category = OccupationCategory::find($id);

        if (! $category) {
            return ApiResponse::error(
                'Kategori tidak ditemukan.',
                [],
                404
            );
        }

        $category->update($request->validated());

        return ApiResponse::success(
            $category,
            'Kategori berhasil diperbarui'
        );
    }
}
