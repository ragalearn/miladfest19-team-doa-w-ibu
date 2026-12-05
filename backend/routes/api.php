<?php

use App\Modules\Auth\Http\Controllers\AuthController;
use App\Modules\Shared\Http\Responses\ApiResponse;
use Illuminate\Support\Facades\Route;

// API Health Check
Route::get('/health', function () {
    return ApiResponse::success(
        [
            'service' => 'CareerPath API',
            'status' => 'ok',
        ],
        'CareerPath API berjalan.'
    );
})->name('api.health');

// Guest Routes
Route::post('/auth/register', [
    AuthController::class,
    'register',
])->name('auth.register');

Route::post('/auth/login', [
    AuthController::class,
    'login',
])
    ->middleware('throttle:6,1')
    ->name('auth.login');

// Authenticated Routes
Route::middleware([
    'auth:sanctum',
    'role:user,admin',
])->group(function () {

    Route::post('/auth/logout', [
        AuthController::class,
        'logout',
    ])->name('auth.logout');

    Route::get('/me', [
        AuthController::class,
        'me',
    ])->name('auth.me');

});
