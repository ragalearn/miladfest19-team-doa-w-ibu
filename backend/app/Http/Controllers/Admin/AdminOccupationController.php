<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminOccupationRequest;
use App\Models\Occupation;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminOccupationController extends Controller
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

        $query = Occupation::query();

        $groupId = $request->query('group_id');
        if ($groupId !== null && $groupId !== '') {
            $query->where('group_id', $groupId);
        }

        $search = $request->query('search');
        if ($search !== null && $search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('code', 'like', '%' . $search . '%')
                    ->orWhere('slug', 'like', '%' . $search . '%');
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
            'Daftar profesi berhasil diambil',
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
        $occupation = Occupation::find($id);

        if (! $occupation) {
            return ApiResponse::error(
                'Profesi tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $occupation,
            'Detail profesi berhasil diambil'
        );
    }

    public function store(AdminOccupationRequest $request)
    {
        $httpRequest = request();
        $occupation = DB::transaction(function () use ($request, $httpRequest) {
            $occupation = Occupation::create($request->validated());

            $this->auditLogger->log(
                'create',
                'occupation',
                $occupation->id,
                null,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $occupation;
        });

        return ApiResponse::success(
            $occupation,
            'Profesi berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminOccupationRequest $request, int $id)
    {
        $httpRequest = request();
        $occupation = Occupation::find($id);

        if (! $occupation) {
            return ApiResponse::error(
                'Profesi tidak ditemukan.',
                [],
                404
            );
        }

        $occupation = DB::transaction(function () use ($request, $httpRequest, $occupation, $id) {
            $oldValues = $occupation->getAttributes();
            $occupation->update($request->validated());

            $this->auditLogger->log(
                'update',
                'occupation',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $occupation->fresh();
        });

        return ApiResponse::success(
            $occupation,
            'Profesi berhasil diperbarui'
        );
    }
}
