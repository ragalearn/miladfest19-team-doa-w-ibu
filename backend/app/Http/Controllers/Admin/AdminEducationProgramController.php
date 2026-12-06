<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminEducationProgramRequest;
use App\Models\EducationProgram;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminEducationProgramController extends Controller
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

        $query = EducationProgram::query();

        $search = $request->query('search');
        if ($search !== null && $search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('code', 'like', '%' . $search . '%')
                    ->orWhere('program_name', 'like', '%' . $search . '%')
                    ->orWhere('field', 'like', '%' . $search . '%')
                    ->orWhere('level', 'like', '%' . $search . '%');
            });
        }

        $publicationStatus = $request->query('publication_status');
        if ($publicationStatus !== null && $publicationStatus !== '') {
            $query->where('publication_status', $publicationStatus);
        }

        $level = $request->query('level');
        if ($level !== null && $level !== '') {
            $query->where('level', $level);
        }

        $field = $request->query('field');
        if ($field !== null && $field !== '') {
            $query->where('field', $field);
        }

        $paginator = $query->orderBy('code')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar program pendidikan berhasil diambil',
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
        $program = EducationProgram::find($id);

        if (! $program) {
            return ApiResponse::error(
                'Program pendidikan tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $program,
            'Detail program pendidikan berhasil diambil'
        );
    }

    public function store(AdminEducationProgramRequest $request)
    {
        $httpRequest = request();
        $program = DB::transaction(function () use ($request, $httpRequest) {
            $payload = $request->validated();
            $payload['publication_status'] = 'draft';

            $program = EducationProgram::create($payload);

            $this->auditLogger->log(
                'create',
                'education_program',
                $program->id,
                null,
                $payload,
                $httpRequest->user()->id,
                $httpRequest
            );

            return $program;
        });

        return ApiResponse::success(
            $program,
            'Program pendidikan berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminEducationProgramRequest $request, int $id)
    {
        $httpRequest = request();
        $program = EducationProgram::find($id);

        if (! $program) {
            return ApiResponse::error(
                'Program pendidikan tidak ditemukan.',
                [],
                404
            );
        }

        $program = DB::transaction(function () use ($request, $httpRequest, $program, $id) {
            $oldValues = $program->getAttributes();
            $program->update($request->validated());

            $this->auditLogger->log(
                'update',
                'education_program',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $program->fresh();
        });

        return ApiResponse::success(
            $program,
            'Program pendidikan berhasil diperbarui'
        );
    }
}
