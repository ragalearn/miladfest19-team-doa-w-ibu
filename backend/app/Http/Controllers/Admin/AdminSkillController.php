<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminSkillRequest;
use App\Models\Skill;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminSkillController extends Controller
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

        $query = Skill::query();

        $search = $request->query('search');
        if ($search !== null && $search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('code', 'like', '%' . $search . '%');
            });
        }

        $paginator = $query->orderBy('code')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar keterampilan berhasil diambil',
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
        $skill = Skill::find($id);

        if (! $skill) {
            return ApiResponse::error(
                'Keterampilan tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $skill,
            'Detail keterampilan berhasil diambil'
        );
    }

    public function store(AdminSkillRequest $request)
    {
        $httpRequest = request();
        $skill = DB::transaction(function () use ($request, $httpRequest) {
            $skill = Skill::create($request->validated());

            $this->auditLogger->log(
                'create',
                'skill',
                $skill->id,
                null,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $skill;
        });

        return ApiResponse::success(
            $skill,
            'Keterampilan berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminSkillRequest $request, int $id)
    {
        $httpRequest = request();
        $skill = Skill::find($id);

        if (! $skill) {
            return ApiResponse::error(
                'Keterampilan tidak ditemukan.',
                [],
                404
            );
        }

        $skill = DB::transaction(function () use ($request, $httpRequest, $skill, $id) {
            $oldValues = $skill->getAttributes();
            $skill->update($request->validated());

            $this->auditLogger->log(
                'update',
                'skill',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $skill->fresh();
        });

        return ApiResponse::success(
            $skill,
            'Keterampilan berhasil diperbarui'
        );
    }

    public function destroy(Request $request, int $id)
    {
        $httpRequest = request();
        $skill = Skill::find($id);

        if (! $skill) {
            return ApiResponse::error(
                'Keterampilan tidak ditemukan.',
                [],
                404
            );
        }

        $hasOccupationSkills = $skill->occupationSkills()->exists();

        if ($hasOccupationSkills) {
            return ApiResponse::error(
                'Keterampilan tidak dapat dihapus karena masih digunakan oleh profesi.',
                [],
                409
            );
        }

        $skill = DB::transaction(function () use ($httpRequest, $skill, $id) {
            $oldValues = $skill->getAttributes();

            $this->auditLogger->log(
                'delete',
                'skill',
                $id,
                $oldValues,
                null,
                $httpRequest->user()->id,
                $httpRequest
            );

            $skill->delete();

            return $skill;
        });

        return ApiResponse::success(
            null,
            'Keterampilan berhasil dihapus'
        );
    }
}
