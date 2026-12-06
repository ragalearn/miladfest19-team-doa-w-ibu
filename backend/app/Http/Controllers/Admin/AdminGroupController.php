<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminGroupRequest;
use App\Models\OccupationGroup;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminGroupController extends Controller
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

        $query = OccupationGroup::query();

        $subcategoryId = $request->query('subcategory_id');
        if ($subcategoryId !== null && $subcategoryId !== '') {
            $query->where('subcategory_id', $subcategoryId);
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
            'Daftar grup berhasil diambil',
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
        $group = OccupationGroup::find($id);

        if (! $group) {
            return ApiResponse::error(
                'Grup tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $group,
            'Detail grup berhasil diambil'
        );
    }

    public function store(AdminGroupRequest $request)
    {
        $httpRequest = request();
        $group = DB::transaction(function () use ($request, $httpRequest) {
            $group = OccupationGroup::create($request->validated());

            $this->auditLogger->log(
                'create',
                'occupation_group',
                $group->id,
                null,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $group;
        });

        return ApiResponse::success(
            $group,
            'Grup berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminGroupRequest $request, int $id)
    {
        $httpRequest = request();
        $group = OccupationGroup::find($id);

        if (! $group) {
            return ApiResponse::error(
                'Grup tidak ditemukan.',
                [],
                404
            );
        }

        $group = DB::transaction(function () use ($request, $httpRequest, $group, $id) {
            $oldValues = $group->getAttributes();
            $group->update($request->validated());

            $this->auditLogger->log(
                'update',
                'occupation_group',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $group->fresh();
        });

        return ApiResponse::success(
            $group,
            'Grup berhasil diperbarui'
        );
    }
}
