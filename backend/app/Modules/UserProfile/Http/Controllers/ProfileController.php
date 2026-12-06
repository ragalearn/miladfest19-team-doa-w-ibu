<?php

namespace App\Modules\UserProfile\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\UserProfile;
use App\Modules\UserProfile\Http\Requests\ExperienceRequest;
use App\Modules\UserProfile\Http\Requests\ProfileRequest;
use App\Modules\Shared\Http\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    /**
     * Mendapatkan profil pengguna yang sedang login.
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->profile;

        $data = [
            'display_name' => $user->name,
            'education_status' => $profile?->education_status ?? null,
            'field_of_study' => $profile?->field_of_study ?? null,
            'age_range' => $profile?->age_range ?? null,
            'location' => $profile?->location ?? null,
            'experiences' => $user->experiences->map(function ($experience) {
                return [
                    'id' => $experience->id,
                    'experience_type' => $experience->experience_type,
                    'title' => $experience->title,
                    'description' => $experience->description,
                    'started_at' => $experience->started_at,
                    'ended_at' => $experience->ended_at,
                    'created_at' => $experience->created_at,
                    'updated_at' => $experience->updated_at,
                ];
            })->values()->all(),
            'educations' => $user->educations->map(function ($education) {
                return [
                    'id' => $education->id,
                    'education_level' => $education->education_level,
                    'program_name' => $education->program_name,
                    'institution' => $education->institution,
                    'qualification' => $education->qualification,
                ];
            })->values()->all(),
        ];

        return ApiResponse::success(
            $data,
            'Data profil berhasil diambil.'
        );
    }

    /**
     * Membuat atau memperbarui profil pengguna.
     */
    public function update(ProfileRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();

        $user->name = $data['display_name'];
        $user->save();

        $profileData = [
            'education_status' => $data['education_status'] ?? null,
            'field_of_study' => $data['field_of_study'] ?? null,
            'age_range' => $data['age_range'] ?? null,
            'location' => $data['location'] ?? null,
        ];

        $profile = UserProfile::where('user_id', $user->id)->first();

        if (!$profile) {
            $profile = $user->profile()->create($profileData);
            $status = 201;
        } else {
            $profile->update($profileData);
            $status = 200;
        }

        return ApiResponse::success(
            [
                'display_name' => $user->name,
                'education_status' => $profile->education_status,
                'field_of_study' => $profile->field_of_study,
                'age_range' => $profile->age_range,
                'location' => $profile->location,
            ],
            $status === 201 ? 'Profil berhasil dibuat.' : 'Profil berhasil diperbarui.',
            [],
            $status
        );
    }

    /**
     * Mendapatkan daftar pengalaman pengguna.
     */
    public function indexExperiences(Request $request): JsonResponse
    {
        $user = $request->user();

        $perPage = $request->query('per_page', 20);
        if (! filter_var($perPage, FILTER_VALIDATE_INT) || $perPage < 1 || $perPage > 100) {
            return ApiResponse::error(
                'per_page harus antara 1 dan 100.',
                [],
                422
            );
        }

        $page = $request->query('page', 1);
        if (! filter_var($page, FILTER_VALIDATE_INT) || $page < 1) {
            return ApiResponse::error(
                'Halaman minimal 1.',
                [],
                422
            );
        }

        $paginator = $user->experiences()
            ->orderByDesc('id')
            ->paginate($perPage, ['*'], 'page', $page);

        $data = collect($paginator->items())->map(function ($experience) {
            return [
                'id' => $experience->id,
                'experience_type' => $experience->experience_type,
                'title' => $experience->title,
                'description' => $experience->description,
                'started_at' => $experience->started_at,
                'ended_at' => $experience->ended_at,
                'created_at' => $experience->created_at,
                'updated_at' => $experience->updated_at,
            ];
        })->values()->all();

        return ApiResponse::success(
            $data,
            'Data pengalaman berhasil diambil.',
            [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ]
        );
    }

    /**
     * Membuat pengalaman baru.
     */
    public function storeExperience(ExperienceRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();

        $experience = $user->experiences()->create([
            'experience_type' => $data['experience_type'],
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'started_at' => $data['started_at'] ?? null,
            'ended_at' => $data['ended_at'] ?? null,
        ]);

        return ApiResponse::success(
            [
                'id' => $experience->id,
                'experience_type' => $experience->experience_type,
                'title' => $experience->title,
                'description' => $experience->description,
                'started_at' => $experience->started_at,
                'ended_at' => $experience->ended_at,
            ],
            'Pengalaman berhasil ditambahkan.',
            [],
            201
        );
    }

    /**
     * Memperbarui pengalaman yang ada.
     */
    public function updateExperience(ExperienceRequest $request, int $experienceId): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();

        $experience = $user->experiences()->find($experienceId);

        if (!$experience) {
            return ApiResponse::error(
                'Data pengalaman tidak ditemukan.',
                [],
                404
            );
        }

        $experience->update([
            'experience_type' => $data['experience_type'],
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'started_at' => $data['started_at'] ?? null,
            'ended_at' => $data['ended_at'] ?? null,
        ]);

        return ApiResponse::success(
            [
                'id' => $experience->id,
                'experience_type' => $experience->experience_type,
                'title' => $experience->title,
                'description' => $experience->description,
                'started_at' => $experience->started_at,
                'ended_at' => $experience->ended_at,
            ],
            'Pengalaman berhasil diperbarui.'
        );
    }

    /**
     * Menghapus pengalaman.
     */
    public function destroyExperience(Request $request, int $experienceId): JsonResponse
    {
        $user = $request->user();

        $experience = $user->experiences()->find($experienceId);

        if (!$experience) {
            return ApiResponse::error(
                'Data pengalaman tidak ditemukan.',
                [],
                404
            );
        }

        $experience->delete();

        return ApiResponse::success(
            null,
            'Pengalaman berhasil dihapus.'
        );
    }
}
