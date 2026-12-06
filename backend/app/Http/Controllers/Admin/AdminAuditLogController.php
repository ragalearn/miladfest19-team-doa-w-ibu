<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Modules\Shared\Http\Responses\ApiResponse;
use Illuminate\Http\Request;

class AdminAuditLogController extends Controller
{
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

        $query = AuditLog::query();

        $actorId = $request->query('actor_id');
        if ($actorId !== null && $actorId !== '') {
            $query->where('actor_id', $actorId);
        }

        $action = $request->query('action');
        if ($action !== null && $action !== '') {
            $query->where('action', $action);
        }

        $entityType = $request->query('entity_type');
        if ($entityType !== null && $entityType !== '') {
            $query->where('entity_type', $entityType);
        }

        $entityId = $request->query('entity_id');
        if ($entityId !== null && $entityId !== '') {
            $query->where('entity_id', $entityId);
        }

        $requestId = $request->query('request_id');
        if ($requestId !== null && $requestId !== '') {
            $query->where('request_id', $requestId);
        }

        $dateFrom = $request->query('date_from');
        if ($dateFrom !== null && $dateFrom !== '') {
            $query->where('created_at', '>=', $dateFrom);
        }

        $dateTo = $request->query('date_to');
        if ($dateTo !== null && $dateTo !== '') {
            $query->where('created_at', '<=', $dateTo);
        }

        $paginator = $query->orderBy('created_at', 'desc')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar log audit berhasil diambil',
            [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ]
        );
    }
}
