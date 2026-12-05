<?php

namespace App\Http\Concerns;

use Illuminate\Http\JsonResponse;

/**
 * Envelope sementara sesuai contoh G1 §4. Jika BE-01 menetapkan envelope pusat,
 * ganti isi trait ini agar memanggil helper pusat; controller tidak perlu diubah.
 */
trait BE02ApiResponse
{
    protected function ok($data = null, string $message = 'Request berhasil', $meta = null, int $status = 200): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
            'meta' => $meta,
            'errors' => null,
        ], $status);
    }

    protected function created($data = null, string $message = 'Data berhasil dibuat'): JsonResponse
    {
        return $this->ok($data, $message, null, 201);
    }

    protected function fail(string $message, int $status = 422, $errors = null): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'data' => null,
            'meta' => null,
            'errors' => $errors,
        ], $status);
    }
}
