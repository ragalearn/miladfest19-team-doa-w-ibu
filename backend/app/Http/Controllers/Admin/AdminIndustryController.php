<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminIndustryRequest;
use App\Models\Industry;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminIndustryController extends Controller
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

        $query = Industry::query();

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
            'Daftar industri berhasil diambil',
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
        $industry = Industry::find($id);

        if (! $industry) {
            return ApiResponse::error(
                'Industri tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $industry,
            'Detail industri berhasil diambil'
        );
    }

    public function store(AdminIndustryRequest $request)
    {
        $httpRequest = request();
        $industry = DB::transaction(function () use ($request, $httpRequest) {
            $payload = $request->validated();
            $payload['publication_status'] = 'draft';

            $industry = Industry::create($payload);

            $this->auditLogger->log(
                'create',
                'industry',
                $industry->id,
                null,
                $payload,
                $httpRequest->user()->id,
                $httpRequest
            );

            return $industry;
        });

        return ApiResponse::success(
            $industry,
            'Industri berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminIndustryRequest $request, int $id)
    {
        $httpRequest = request();
        $industry = Industry::find($id);

        if (! $industry) {
            return ApiResponse::error(
                'Industri tidak ditemukan.',
                [],
                404
            );
        }

        $industry = DB::transaction(function () use ($request, $httpRequest, $industry, $id) {
            $oldValues = $industry->getAttributes();
            $industry->update($request->validated());

            $this->auditLogger->log(
                'update',
                'industry',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $industry->fresh();
        });

        return ApiResponse::success(
            $industry,
            'Industri berhasil diperbarui'
        );
    }
}
