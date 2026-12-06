<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminOccupationEducationRequest;
use App\Models\OccupationEducation;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminOccupationEducationController extends Controller
{
    private AuditLogger $auditLogger;

    private const RELATIONS = [
        'occupation:id,code,name',
        'educationProgram:id,code,level,field,program_name',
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

        $query = OccupationEducation::query()->with(self::RELATIONS);

        $occupationId = $request->query('occupation_id');
        if ($occupationId !== null && $occupationId !== '') {
            $query->where('occupation_id', $occupationId);
        }

        $educationProgramId = $request->query('education_program_id');
        if ($educationProgramId !== null && $educationProgramId !== '') {
            $query->where('education_program_id', $educationProgramId);
        }

        $relationshipType = $request->query('relationship_type');
        if ($relationshipType !== null && $relationshipType !== '') {
            $query->where('relationship_type', ucfirst(strtolower($relationshipType)));
        }

        $paginator = $query->orderBy('id', 'desc')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar pendidikan profesi berhasil diambil',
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
        $education = OccupationEducation::with(self::RELATIONS)->find($id);

        if (! $education) {
            return ApiResponse::error(
                'Pendidikan profesi tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $education,
            'Detail pendidikan profesi berhasil diambil'
        );
    }

    public function store(AdminOccupationEducationRequest $request)
    {
        $httpRequest = request();
        $education = DB::transaction(function () use ($request, $httpRequest) {
            $education = OccupationEducation::create($request->validated());

            $this->auditLogger->log(
                'create',
                'occupation_education',
                $education->id,
                null,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $education;
        });

        return ApiResponse::success(
            $education->load(self::RELATIONS),
            'Pendidikan profesi berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminOccupationEducationRequest $request, int $id)
    {
        $httpRequest = request();
        $education = OccupationEducation::find($id);

        if (! $education) {
            return ApiResponse::error(
                'Pendidikan profesi tidak ditemukan.',
                [],
                404
            );
        }

        $education = DB::transaction(function () use ($request, $httpRequest, $education, $id) {
            $oldValues = $education->getAttributes();
            $education->update($request->validated());

            $this->auditLogger->log(
                'update',
                'occupation_education',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $education->fresh()->load(self::RELATIONS);
        });

        return ApiResponse::success(
            $education,
            'Pendidikan profesi berhasil diperbarui'
        );
    }

    public function destroy(Request $request, int $id)
    {
        $httpRequest = request();
        $education = OccupationEducation::find($id);

        if (! $education) {
            return ApiResponse::error(
                'Pendidikan profesi tidak ditemukan.',
                [],
                404
            );
        }

        DB::transaction(function () use ($httpRequest, $education, $id) {
            $oldValues = $education->getAttributes();

            $this->auditLogger->log(
                'delete',
                'occupation_education',
                $id,
                $oldValues,
                null,
                $httpRequest->user()->id,
                $httpRequest
            );

            $education->delete();
        });

        return ApiResponse::success(
            null,
            'Pendidikan profesi berhasil dihapus'
        );
    }
}
