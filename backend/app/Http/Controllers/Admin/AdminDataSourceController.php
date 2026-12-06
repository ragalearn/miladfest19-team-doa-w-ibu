<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminDataSourceRequest;
use App\Models\DataSource;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminDataSourceController extends Controller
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

        $query = DataSource::query();

        $search = $request->query('search');
        if ($search !== null && $search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('code', 'like', '%' . $search . '%');
            });
        }

        $type = $request->query('type');
        if ($type !== null && $type !== '') {
            $query->where('type', $type);
        }

        $verificationStatus = $request->query('verification_status');
        if ($verificationStatus !== null && $verificationStatus !== '') {
            $query->where('verification_status', $verificationStatus);
        }

        $paginator = $query->orderBy('code')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar sumber data berhasil diambil',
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
        $dataSource = DataSource::find($id);

        if (! $dataSource) {
            return ApiResponse::error(
                'Sumber data tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $dataSource,
            'Detail sumber data berhasil diambil'
        );
    }

    public function store(AdminDataSourceRequest $request)
    {
        $httpRequest = request();
        $dataSource = DB::transaction(function () use ($request, $httpRequest) {
            $dataSource = DataSource::create($request->validated());

            $this->auditLogger->log(
                'create',
                'data_source',
                $dataSource->id,
                null,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $dataSource;
        });

        return ApiResponse::success(
            $dataSource,
            'Sumber data berhasil dibuat',
            [],
            201
        );
    }

    public function update(AdminDataSourceRequest $request, int $id)
    {
        $httpRequest = request();
        $dataSource = DataSource::find($id);

        if (! $dataSource) {
            return ApiResponse::error(
                'Sumber data tidak ditemukan.',
                [],
                404
            );
        }

        $dataSource = DB::transaction(function () use ($request, $httpRequest, $dataSource, $id) {
            $oldValues = $dataSource->getAttributes();
            $dataSource->update($request->validated());

            $this->auditLogger->log(
                'update',
                'data_source',
                $id,
                $oldValues,
                $request->validated(),
                $httpRequest->user()->id,
                $httpRequest
            );

            return $dataSource->fresh();
        });

        return ApiResponse::success(
            $dataSource,
            'Sumber data berhasil diperbarui'
        );
    }

    public function verify(Request $request, int $id)
    {
        $httpRequest = request();
        $dataSource = DataSource::find($id);

        if (! $dataSource) {
            return ApiResponse::error(
                'Sumber data tidak ditemukan.',
                [],
                404
            );
        }

        $dataSource = DB::transaction(function () use ($httpRequest, $dataSource, $id) {
            $oldValues = $dataSource->getAttributes();
            $dataSource->update([
                'verification_status' => 'verified',
                'verified_by' => $httpRequest->user()->id,
                'verified_at' => now(),
            ]);

            $this->auditLogger->log(
                'verify',
                'data_source',
                $id,
                $oldValues,
                [
                    'verification_status' => 'verified',
                    'verified_by' => $httpRequest->user()->id,
                    'verified_at' => now(),
                ],
                $httpRequest->user()->id,
                $httpRequest
            );

            return $dataSource->fresh();
        });

        return ApiResponse::success(
            $dataSource,
            'Sumber data berhasil diverifikasi'
        );
    }

    public function reject(Request $request, int $id)
    {
        $httpRequest = request();
        $dataSource = DataSource::find($id);

        if (! $dataSource) {
            return ApiResponse::error(
                'Sumber data tidak ditemukan.',
                [],
                404
            );
        }

        $reason = $httpRequest->input('reason');

        if (! $reason || trim($reason) === '') {
            return ApiResponse::error(
                'Alasan penolakan wajib diisi.',
                ['reason' => ['Alasan penolakan wajib diisi.']],
                422
            );
        }

        $dataSource = DB::transaction(function () use ($httpRequest, $dataSource, $id, $reason) {
            $oldValues = $dataSource->getAttributes();
            $dataSource->update([
                'verification_status' => 'rejected',
            ]);

            $this->auditLogger->log(
                'reject',
                'data_source',
                $id,
                $oldValues,
                [
                    'verification_status' => 'rejected',
                    'rejection_reason' => $reason,
                ],
                $httpRequest->user()->id,
                $httpRequest
            );

            return $dataSource->fresh();
        });

        return ApiResponse::success(
            $dataSource,
            'Sumber data ditolak'
        );
    }
}
