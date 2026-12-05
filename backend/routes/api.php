<?php

use App\Modules\Shared\Http\Responses\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Endpoint untuk mengambil informasi user yang sedang login.
Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Endpoint untuk memeriksa kondisi API CareerPath.
Route::get('/health', function () {
    return ApiResponse::success(
        [
            'service' => 'CareerPath API',
            'status' => 'ok',
        ],
        'CareerPath API berjalan.'
    );
})->name('api.health');

require __DIR__.'/be02_api.php';
