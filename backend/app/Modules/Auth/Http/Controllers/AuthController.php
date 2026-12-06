<?php

namespace App\Modules\Auth\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use App\Modules\Shared\Http\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Register a new CareerPath user.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data): User {
            $user = User::query()->create([
                'name' => $data['display_name'],
                'email' => $data['email'],
                'password' => $data['password'],
            ]);

            // Role dan status ditentukan oleh backend.
            // Client tidak boleh menentukan role sendiri.
            $user->role = 'user';
            $user->status = 'active';
            $user->save();

            return $user;
        });

        return ApiResponse::success(
            [
                'user' => $this->userData($user),
            ],
            'Akun berhasil didaftarkan.',
            [],
            201
        );
    }

    /**
     * Authenticate user and issue a Bearer token.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::query()
            ->where('email', $data['email'])
            ->first();

        if (
            ! $user ||
            ! Hash::check($data['password'], $user->password)
        ) {
            return ApiResponse::error(
                'Email atau password tidak sesuai.',
                [],
                401
            );
        }

        if ($user->status !== 'active') {
            return ApiResponse::error(
                'Akun dinonaktifkan. Silakan hubungi administrator.',
                [],
                403
            );
        }

        $expiresAt = now()->addMinutes(
            (int) config('sanctum.expiration', 10080)
        );

        $token = $user->createToken(
            $data['device_name'] ?? 'careerpath-web',
            ['*'],
            $expiresAt
        );

        $user->forceFill([
            'last_login_at' => now(),
        ])->save();

        return ApiResponse::success(
            [
                'access_token' => $token->plainTextToken,
                'token_type' => 'Bearer',
                'expires_at' => $expiresAt->toIso8601String(),
                'user' => $this->userData($user),
            ],
            'Login berhasil.'
        );
    }

    /**
     * Revoke the current Bearer token.
     */
    public function logout(Request $request): JsonResponse
    {
        $currentToken = $request->user()->currentAccessToken();

        if ($currentToken !== null) {
            $currentToken->delete();
        }

        return ApiResponse::success(
            null,
            'Logout berhasil.'
        );
    }

    /**
     * Get the currently authenticated user.
     */
    public function me(Request $request): JsonResponse
    {
        return ApiResponse::success(
            [
                'user' => $this->userData($request->user()),
            ],
            'Data pengguna berhasil diambil.'
        );
    }

    /**
     * Format user data for the frontend.
     *
     * Database: name
     * API: display_name
     */
    private function userData(User $user): array
    {
        return [
            'id' => $user->id,
            'display_name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
        ];
    }
}
