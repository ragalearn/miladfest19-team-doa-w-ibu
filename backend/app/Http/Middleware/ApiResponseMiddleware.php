<?php

namespace App\Http\Middleware;

use App\Modules\Shared\Http\Responses\ApiResponse;
use Closure;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Illuminate\Support\Str;
use Throwable;

class ApiResponseMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        // Middleware ini hanya berlaku untuk API CareerPath.
        if (! $request->is('api', 'api/*')) {
            return $next($request);
        }

        // Generate request ID untuk pelacakan request.
        $requestId = 'req_' . (string) Str::ulid();

        $request->attributes->set('request_id', $requestId);

        try {
            $response = $next($request);
        } catch (ValidationException $exception) {
            $response = ApiResponse::error(
                'Data yang dikirim tidak valid',
                $exception->errors(),
                422
            );
        } catch (AuthenticationException $exception) {
            $response = ApiResponse::error(
                'Autentikasi diperlukan. Silakan login.',
                [],
                401
            );
        } catch (AuthorizationException $exception) {
            $response = ApiResponse::error(
                'Anda tidak memiliki izin untuk melakukan tindakan ini.',
                [],
                403
            );
        } catch (ModelNotFoundException $exception) {
            $response = ApiResponse::error(
                'Data yang diminta tidak ditemukan.',
                [],
                404
            );
        } catch (HttpExceptionInterface $exception) {
            $status = $exception->getStatusCode();

            if ($status < 400 || $status > 599) {
                $status = 500;
            }

            $message = match ($status) {
                400 => 'Permintaan tidak valid.',
                401 => 'Autentikasi diperlukan.',
                403 => 'Anda tidak memiliki akses.',
                404 => 'Resource tidak ditemukan.',
                409 => 'Terjadi konflik dengan kondisi data saat ini.',
                422 => 'Data yang dikirim tidak valid.',
                429 => 'Terlalu banyak permintaan.',
                default => $status >= 500
                    ? 'Terjadi kesalahan pada server.'
                    : 'Permintaan tidak dapat diproses.',
            };

            $response = ApiResponse::error(
                $message,
                [],
                $status
            );
        } catch (Throwable $exception) {
            report($exception);

            $response = ApiResponse::error(
                'Terjadi kesalahan pada server.',
                [],
                500
            );
        }

        // Sertakan request ID di header HTTP.
        $response->headers->set('X-Request-ID', $requestId);

        return $response;
    }
}
