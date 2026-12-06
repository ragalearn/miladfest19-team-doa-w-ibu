<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminUserController extends Controller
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

        $query = User::query();

        $search = $request->query('search');
        if ($search !== null && $search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('email', 'like', '%' . $search . '%');
            });
        }

        $role = $request->query('role');
        if ($role !== null && $role !== '') {
            $query->where('role', $role);
        }

        $status = $request->query('status');
        if ($status !== null && $status !== '') {
            $query->where('status', $status);
        }

        $paginator = $query->orderBy('name')
            ->paginate((int) $perPage, ['*'], 'page', (int) $page);

        return ApiResponse::success(
            $paginator->items(),
            'Daftar pengguna berhasil diambil',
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
        $user = User::find($id);

        if (! $user) {
            return ApiResponse::error(
                'Pengguna tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            $user,
            'Detail pengguna berhasil diambil'
        );
    }

    public function updateRole(Request $request, int $id)
    {
        $request->validate([
            'role' => ['required', 'string', Rule::in(['user', 'admin'])],
        ]);

        $targetUser = User::find($id);

        if (! $targetUser) {
            return ApiResponse::error(
                'Pengguna tidak ditemukan.',
                [],
                404
            );
        }

        $actor = $request->user();

        if ($targetUser->id === $actor->id) {
            return ApiResponse::error(
                'Tidak dapat mengubah role sendiri.',
                ['role' => ['Tidak dapat mengubah role sendiri.']],
                422
            );
        }

        $newRole = $request->input('role');

        if ($targetUser->role === 'admin' && $newRole !== 'admin') {
            $activeAdminCount = User::where('role', 'admin')
                ->where('status', 'active')
                ->where('id', '!=', $targetUser->id)
                ->count();

            if ($activeAdminCount === 0) {
                return ApiResponse::error(
                    'Tidak dapat mengubah role admin terakhir. Minimal satu admin aktif harus tetap ada.',
                    ['role' => ['Admin terakhir tidak dapat diubah ke role lain.']],
                    409
                );
            }
        }

        $targetUser = DB::transaction(function () use ($request, $targetUser, $actor, $newRole, $id) {
            $oldValues = $targetUser->getAttributes();
            $targetUser->role = $newRole;
            $targetUser->save();

            $this->auditLogger->log(
                'update_role',
                'user',
                $id,
                $oldValues,
                ['role' => $newRole],
                $actor->id,
                $request
            );

            return $targetUser->fresh();
        });

        return ApiResponse::success(
            $targetUser,
            'Role pengguna berhasil diperbarui'
        );
    }

    public function updateStatus(Request $request, int $id)
    {
        $request->validate([
            'status' => ['required', 'string', Rule::in(['active', 'disabled'])],
            'disabled_reason' => ['nullable', 'string', 'max:255'],
        ]);

        $targetUser = User::find($id);

        if (! $targetUser) {
            return ApiResponse::error(
                'Pengguna tidak ditemukan.',
                [],
                404
            );
        }

        $actor = $request->user();

        if ($targetUser->id === $actor->id) {
            return ApiResponse::error(
                'Tidak dapat menonaktifkan akun sendiri.',
                ['status' => ['Tidak dapat menonaktifkan akun sendiri.']],
                422
            );
        }

        $newStatus = $request->input('status');

        if ($newStatus === 'disabled' && $targetUser->role === 'admin') {
            $activeAdminCount = User::where('role', 'admin')
                ->where('status', 'active')
                ->where('id', '!=', $targetUser->id)
                ->count();

            if ($activeAdminCount === 0) {
                return ApiResponse::error(
                    'Tidak dapat menonaktifkan admin terakhir. Minimal satu admin aktif harus tetap ada.',
                    ['status' => ['Admin terakhir tidak dapat dinonaktifkan.']],
                    409
                );
            }
        }

        $targetUser = DB::transaction(function () use ($request, $targetUser, $actor, $newStatus, $id) {
            $oldValues = $targetUser->getAttributes();

            if ($newStatus === 'disabled') {
                $targetUser->status = 'disabled';
                $targetUser->disabled_at = now();
                $targetUser->disabled_reason = $request->input('disabled_reason');
                $targetUser->save();

                $newValues = [
                    'status' => 'disabled',
                    'disabled_at' => now(),
                    'disabled_reason' => $request->input('disabled_reason'),
                ];
            } else {
                $targetUser->status = 'active';
                $targetUser->disabled_at = null;
                $targetUser->disabled_reason = null;
                $targetUser->save();

                $newValues = [
                    'status' => 'active',
                    'disabled_at' => null,
                    'disabled_reason' => null,
                ];
            }

            $this->auditLogger->log(
                $newStatus === 'disabled' ? 'disable' : 'enable',
                'user',
                $id,
                $oldValues,
                $newValues,
                $actor->id,
                $request
            );

            return $targetUser->fresh();
        });

        return ApiResponse::success(
            $targetUser,
            'Status pengguna berhasil diperbarui'
        );
    }
}
