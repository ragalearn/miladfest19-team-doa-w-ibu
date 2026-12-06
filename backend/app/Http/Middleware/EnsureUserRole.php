<?php

namespace App\Http\Middleware;

use App\Modules\Shared\Http\Responses\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserRole
{
    /**
     * Check whether the authenticated user
     * has one of the required roles.
     */
    public function handle(
        Request $request,
        Closure $next,
        string ...$roles
    ): Response {
        $user = $request->user();

        // Pastikan pengguna sudah terautentikasi.
        if (! $user) {
            return ApiResponse::error(
                'Autentikasi diperlukan.',
                [],
                401
            );
        }

        // Akun yang tidak aktif tidak boleh mengakses API.
        if ($user->status !== 'active') {
            return ApiResponse::error(
                'Akun tidak aktif.',
                [],
                403
            );
        }

        // Pastikan role pengguna sesuai dengan izin route.
        if (
            empty($roles) ||
            ! in_array($user->role, $roles, true)
        ) {
            return ApiResponse::error(
                'Anda tidak memiliki hak akses.',
                [],
                403
            );
        }

        return $next($request);
    }
}
