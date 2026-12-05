<?php

namespace App\Http\Concerns;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Envelope BE-02, disamakan dengan baseline BE-01:
 * success = data, message, meta, request_id; error = data(null), message, errors, request_id (tanpa field success).
 * Jika BE-01 menetapkan envelope/pagination pusat, cukup ubah isi trait ini; controller tidak perlu diubah.
 * request_id diambil dari attribute 'request_id' (bila middleware BE-01 mengisinya) atau header X-Request-Id.
 */
trait BE02ApiResponse
{
    protected function requestId(): ?string
    {
        $r = request();
        $id = $r->attributes->get('request_id') ?? $r->header('X-Request-Id');

        return $id !== null ? (string) $id : null;
    }

    protected function ok($data = null, string $message = 'Request berhasil', $meta = null, int $status = 200): JsonResponse
    {
        return response()->json([
            'data' => $data,
            'message' => $message,
            'meta' => $meta,
            'request_id' => $this->requestId(),
        ], $status);
    }

    protected function created($data = null, string $message = 'Data berhasil dibuat'): JsonResponse
    {
        return $this->ok($data, $message, null, 201);
    }

    protected function fail(string $message, int $status = 422, $errors = null): JsonResponse
    {
        return response()->json([
            'data' => null,
            'message' => $message,
            'errors' => $errors,
            'request_id' => $this->requestId(),
        ], $status);
    }

    /**
     * Pagination seragam: ?page=&per_page=. per_page default/maks dari config('careerpath.pagination').
     * per_page tidak valid (<1 / bukan angka) -> default; melebihi maks -> dipotong ke maks.
     * Query HARUS sudah punya orderBy yang deterministik.
     */
    protected function paginated($query, Request $request, string $message = 'Request berhasil'): JsonResponse
    {
        $cfg = config('careerpath.pagination');
        $per = (int) $request->query('per_page', $cfg['default_per_page']);
        if ($per < 1) {
            $per = $cfg['default_per_page'];
        }
        $per = min($per, $cfg['max_per_page']);

        $page = $query->paginate($per);

        return $this->ok($page->items(), $message, [
            'current_page' => $page->currentPage(),
            'per_page' => $page->perPage(),
            'total' => $page->total(),
            'last_page' => $page->lastPage(),
        ]);
    }
}
