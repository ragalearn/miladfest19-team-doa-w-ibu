<?php

namespace App\Modules\UserProfile\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\UserEducation;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\UserProfile\Http\Requests\EducationRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EducationController extends Controller
{
    /**
     * Mendapatkan daftar pendidikan pengguna dengan pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $page = (int) $request->query('page', 1);
        $perPage = (int) $request->query('per_page', 15);

        if ($page < 1) {
            return ApiResponse::error(
                'Halaman minimal 1.',
                [],
                422
            );
        }

        if ($perPage < 1 || $perPage > 100) {
            return ApiResponse::error(
                'per_page harus antara 1 dan 100.',
                [],
                422
            );
        }

        $paginator = $user->educations()
            ->orderByDesc('id')
            ->paginate($perPage, ['*'], 'page', $page);

        $data = collect($paginator->items())->map(function ($education) {
            return [
                'id' => $education->id,
                'education_level' => $education->education_level,
                'program_name' => $education->program_name,
                'institution' => $education->institution,
                'qualification' => $education->qualification,
            ];
        })->values()->all();

        return ApiResponse::success(
            $data,
            'Data pendidikan berhasil diambil.',
            [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ]
        );
    }

    /**
     * Membuat pendidikan baru.
     */
    public function store(EducationRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();

        $education = $user->educations()->create([
            'education_level' => $data['education_level'],
            'program_name' => $data['program_name'] ?? null,
            'institution' => $data['institution'] ?? null,
            'qualification' => $data['qualification'] ?? null,
        ]);

        return ApiResponse::success(
            [
                'id' => $education->id,
                'education_level' => $education->education_level,
                'program_name' => $education->program_name,
                'institution' => $education->institution,
                'qualification' => $education->qualification,
            ],
            'Pendidikan berhasil ditambahkan.',
            [],
            201
        );
    }

    /**
     * Memperbarui pendidikan yang ada.
     */
    public function update(EducationRequest $request, int $educationId): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();

        $education = $user->educations()->find($educationId);

        if (!$education) {
            return ApiResponse::error(
                'Data pendidikan tidak ditemukan.',
                [],
                404
            );
        }

        $education->update([
            'education_level' => $data['education_level'],
            'program_name' => $data['program_name'] ?? null,
            'institution' => $data['institution'] ?? null,
            'qualification' => $data['qualification'] ?? null,
        ]);

        return ApiResponse::success(
            [
                'id' => $education->id,
                'education_level' => $education->education_level,
                'program_name' => $education->program_name,
                'institution' => $education->institution,
                'qualification' => $education->qualification,
            ],
            'Pendidikan berhasil diperbarui.'
        );
    }

    /**
     * Menghapus pendidikan.
     */
    public function destroy(Request $request, int $educationId): JsonResponse
    {
        $user = $request->user();

        $education = $user->educations()->find($educationId);

        if (!$education) {
            return ApiResponse::error(
                'Data pendidikan tidak ditemukan.',
                [],
                404
            );
        }

        $education->delete();

        return ApiResponse::success(
            null,
            'Pendidikan berhasil dihapus.'
        );
    }
}
