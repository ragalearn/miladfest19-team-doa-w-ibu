<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

/**
 * Pengaman API Admin BE-02.
 * - config('careerpath.admin.enabled') = false  -> 404 (endpoint dianggap tidak ada).
 * - Gate/permission config('careerpath.admin.ability') belum ada atau ditolak -> 403 (deny by default).
 * BE-02 TIDAK membuat sistem permission sendiri; ability harus berasal dari BE-01.
 */
class Be02AdminOnly
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! config('careerpath.admin.enabled')) {
            return $this->deny('Endpoint tidak ditemukan', 404, $request);
        }
        $user = $request->user();
        if (! $user || ! Gate::forUser($user)->allows(config('careerpath.admin.ability'))) {
            return $this->deny('Anda tidak memiliki izin untuk aksi ini', 403, $request);
        }

        return $next($request);
    }

    private function deny(string $message, int $status, Request $request): Response
    {
        $id = $request->attributes->get('request_id') ?? $request->header('X-Request-Id');

        return response()->json([
            'success' => false, 'message' => $message, 'data' => null, 'meta' => null,
            'errors' => null, 'request_id' => $id !== null ? (string) $id : null,
        ], $status);
    }
}
