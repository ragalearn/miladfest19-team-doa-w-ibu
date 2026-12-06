<?php

namespace App\Modules\Shared\Http\Responses;

use Illuminate\Http\JsonResponse;

final class ApiResponse
{
    /**
     * Standard successful API response.
     */
    public static function success(
        mixed $data,
        string $message,
        array $meta = [],
        int $status = 200
    ): JsonResponse {
        return response()->json([
            'data' => $data,
            'message' => $message,
            'meta' => (object) $meta,
            'request_id' => request()->attributes->get('request_id'),
        ], $status);
    }

    /**
     * Standard failed API response.
     */
    public static function error(
        string $message,
        array $errors = [],
        int $status = 400
    ): JsonResponse {
        return response()->json([
            'data' => null,
            'message' => $message,
            'errors' => (object) $errors,
            'request_id' => request()->attributes->get('request_id'),
        ], $status);
    }
}
