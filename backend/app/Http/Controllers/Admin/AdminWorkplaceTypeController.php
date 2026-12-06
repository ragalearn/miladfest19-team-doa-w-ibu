<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminWorkplaceTypeRequest;
use App\Models\WorkplaceType;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminWorkplaceTypeController extends Controller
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

        $query = WorkplaceType::query()->with('industry:id,code,name');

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

        $industryId = $request->query('industry_id');
        if ($industryId !== null && $industryId !== '') {
            $query->where('industry_id', $industryId);
        }

        $paginator = $query->orderBy('code')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar tipe tempat kerja berhasil diambil',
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
        $workplaceType = WorkplaceType::with('industry:id,code,name')->find($id);

        if (! $workplaceType) {
            return ApiResponse::error(
                'Tipe tempat kerja tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $workplaceType,
            'Detail tipe tempat kerja berhasil diambil'
        );
    }

    public function store(AdminWorkplaceTypeRequest $request)
    {
        $httpRequest = request();
        $workplaceType = DB::transaction(function () use ($request, $httpRequest) {
            $payload = $request->validated();
            $payload['publication_status'] = 'draft';

            $workplaceType = WorkplaceType::create($payload);

            $this->auditLogger->log(
                'create',
                'workplace_type',
                $workplaceType->id,
                null,
                $payload,
                $httpRequest->user()->id,
                $httpRequest
            );

            return $workplaceType;
        });

        return ApiResponse::success(
            $workplaceType->load('industry:id,code,name'),
            'Tipe tempat kerja berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminWorkplaceTypeRequest $request, int $id)
    {
        $httpRequest = request();
        $workplaceType = WorkplaceType::find($id);

        if (! $workplaceType) {
            return ApiResponse::error(
                'Tipe tempat kerja tidak ditemukan.',
                [],
                404
            );
        }

        $workplaceType = DB::transaction(function () use ($request, $httpRequest, $workplaceType, $id) {
            $oldValues = $workplaceType->getAttributes();
            $workplaceType->update($request->validated());

            $this->auditLogger->log(
                'update',
                'workplace_type',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $workplaceType->fresh()->load('industry:id,code,name');
        });

        return ApiResponse::success(
            $workplaceType,
            'Tipe tempat kerja berhasil diperbarui'
        );
    }
}
