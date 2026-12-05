<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminSubcategoryRequest;
use App\Models\OccupationSubcategory;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminSubcategoryController extends Controller
{
    private AuditLogger $auditLogger;

    public function __construct(AuditLogger $auditLogger)
    {
        $this->auditLogger = $auditLogger;
    }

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

        $query = OccupationSubcategory::query();

        $categoryId = $request->query('category_id');
        if ($categoryId !== null && $categoryId !== '') {
            $query->where('category_id', $categoryId);
        }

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
            'Daftar subkategori berhasil diambil',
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
        $subcategory = OccupationSubcategory::find($id);

        if (! $subcategory) {
            return ApiResponse::error(
                'Subkategori tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $subcategory,
            'Detail subkategori berhasil diambil'
        );
    }

    public function store(AdminSubcategoryRequest $request)
    {
        $httpRequest = request();
        $subcategory = DB::transaction(function () use ($request, $httpRequest) {
            $subcategory = OccupationSubcategory::create($request->validated());

            $this->auditLogger->log(
                'create',
                'occupation_subcategory',
                $subcategory->id,
                null,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $subcategory;
        });

        return ApiResponse::success(
            $subcategory,
            'Subkategori berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminSubcategoryRequest $request, int $id)
    {
        $httpRequest = request();
        $subcategory = OccupationSubcategory::find($id);

        if (! $subcategory) {
            return ApiResponse::error(
                'Subkategori tidak ditemukan.',
                [],
                404
            );
        }

        $subcategory = DB::transaction(function () use ($request, $httpRequest, $subcategory, $id) {
            $oldValues = $subcategory->getAttributes();
            $subcategory->update($request->validated());

            $this->auditLogger->log(
                'update',
                'occupation_subcategory',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $subcategory->fresh();
        });

        return ApiResponse::success(
            $subcategory,
            'Subkategori berhasil diperbarui'
        );
    }
}
