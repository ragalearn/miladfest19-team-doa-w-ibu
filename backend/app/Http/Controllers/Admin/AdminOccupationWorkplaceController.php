<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminOccupationWorkplaceRequest;
use App\Models\OccupationWorkplace;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminOccupationWorkplaceController extends Controller
{
    private AuditLogger $auditLogger;

    private const RELATIONS = [
        'occupation:id,code,name',
        'workplaceType:id,industry_id,code,name',
        'workplaceType.industry:id,code,name',
        'source:id,code,name,verified_at',
    ];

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

        $query = OccupationWorkplace::query()->with(self::RELATIONS);

        $occupationId = $request->query('occupation_id');
        if ($occupationId !== null && $occupationId !== '') {
            $query->where('occupation_id', $occupationId);
        }

        $workplaceTypeId = $request->query('workplace_type_id');
        if ($workplaceTypeId !== null && $workplaceTypeId !== '') {
            $query->where('workplace_type_id', $workplaceTypeId);
        }

        $industryId = $request->query('industry_id');
        if ($industryId !== null && $industryId !== '') {
            $query->whereHas('workplaceType', fn ($q) => $q->where('industry_id', $industryId));
        }

        $paginator = $query->orderBy('id', 'desc')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar tempat kerja profesi berhasil diambil',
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
        $workplace = OccupationWorkplace::with(self::RELATIONS)->find($id);

        if (! $workplace) {
            return ApiResponse::error(
                'Tempat kerja profesi tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $workplace,
            'Detail tempat kerja profesi berhasil diambil'
        );
    }

    public function store(AdminOccupationWorkplaceRequest $request)
    {
        $httpRequest = request();
        $workplace = DB::transaction(function () use ($request, $httpRequest) {
            $workplace = OccupationWorkplace::create($request->validated());

            $this->auditLogger->log(
                'create',
                'occupation_workplace',
                $workplace->id,
                null,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $workplace;
        });

        return ApiResponse::success(
            $workplace->load(self::RELATIONS),
            'Tempat kerja profesi berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminOccupationWorkplaceRequest $request, int $id)
    {
        $httpRequest = request();
        $workplace = OccupationWorkplace::find($id);

        if (! $workplace) {
            return ApiResponse::error(
                'Tempat kerja profesi tidak ditemukan.',
                [],
                404
            );
        }

        $workplace = DB::transaction(function () use ($request, $httpRequest, $workplace, $id) {
            $oldValues = $workplace->getAttributes();
            $workplace->update($request->validated());

            $this->auditLogger->log(
                'update',
                'occupation_workplace',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $workplace->fresh()->load(self::RELATIONS);
        });

        return ApiResponse::success(
            $workplace,
            'Tempat kerja profesi berhasil diperbarui'
        );
    }

    public function destroy(Request $request, int $id)
    {
        $httpRequest = request();
        $workplace = OccupationWorkplace::find($id);

        if (! $workplace) {
            return ApiResponse::error(
                'Tempat kerja profesi tidak ditemukan.',
                [],
                404
            );
        }

        DB::transaction(function () use ($httpRequest, $workplace, $id) {
            $oldValues = $workplace->getAttributes();

            $this->auditLogger->log(
                'delete',
                'occupation_workplace',
                $id,
                $oldValues,
                null,
                $httpRequest->user()->id,
                $httpRequest
            );

            $workplace->delete();
        });

        return ApiResponse::success(
            null,
            'Tempat kerja profesi berhasil dihapus'
        );
    }
}
