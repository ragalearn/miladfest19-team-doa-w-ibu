<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminOccupationSkillRequest;
use App\Models\OccupationSkill;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminOccupationSkillController extends Controller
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

        $query = OccupationSkill::query();

        $occupationId = $request->query('occupation_id');
        if ($occupationId !== null && $occupationId !== '') {
            $query->where('occupation_id', $occupationId);
        }

        $skillId = $request->query('skill_id');
        if ($skillId !== null && $skillId !== '') {
            $query->where('skill_id', $skillId);
        }

        $paginator = $query->orderBy('id')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar relasi profesi-keterampilan berhasil diambil',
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
        $occupationSkill = OccupationSkill::find($id);

        if (! $occupationSkill) {
            return ApiResponse::error(
                'Relasi profesi-keterampilan tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $occupationSkill,
            'Detail relasi profesi-keterampilan berhasil diambil'
        );
    }

    public function store(AdminOccupationSkillRequest $request)
    {
        $httpRequest = request();
        $occupationSkill = DB::transaction(function () use ($request, $httpRequest) {
            $occupationSkill = OccupationSkill::create($request->validated());

            $this->auditLogger->log(
                'create',
                'occupation_skill',
                $occupationSkill->id,
                null,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $occupationSkill;
        });

        return ApiResponse::success(
            $occupationSkill,
            'Relasi profesi-keterampilan berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminOccupationSkillRequest $request, int $id)
    {
        $httpRequest = request();
        $occupationSkill = OccupationSkill::find($id);

        if (! $occupationSkill) {
            return ApiResponse::error(
                'Relasi profesi-keterampilan tidak ditemukan.',
                [],
                404
            );
        }

        $occupationSkill = DB::transaction(function () use ($request, $httpRequest, $occupationSkill, $id) {
            $oldValues = $occupationSkill->getAttributes();
            $occupationSkill->update($request->validated());

            $this->auditLogger->log(
                'update',
                'occupation_skill',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $occupationSkill->fresh();
        });

        return ApiResponse::success(
            $occupationSkill,
            'Relasi profesi-keterampilan berhasil diperbarui'
        );
    }

    public function destroy(Request $request, int $id)
    {
        $httpRequest = request();
        $occupationSkill = OccupationSkill::find($id);

        if (! $occupationSkill) {
            return ApiResponse::error(
                'Relasi profesi-keterampilan tidak ditemukan.',
                [],
                404
            );
        }

        $occupationSkill = DB::transaction(function () use ($httpRequest, $occupationSkill, $id) {
            $oldValues = $occupationSkill->getAttributes();

            $this->auditLogger->log(
                'delete',
                'occupation_skill',
                $id,
                $oldValues,
                null,
                $httpRequest->user()->id,
                $httpRequest
            );

            $occupationSkill->delete();

            return $occupationSkill;
        });

        return ApiResponse::success(
            null,
            'Relasi profesi-keterampilan berhasil dihapus'
        );
    }
}
