<?php

use App\Http\Controllers\PublicCategoryController;
use App\Modules\Auth\Http\Controllers\AuthController;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\UserProfile\Http\Controllers\EducationController;
use App\Modules\UserProfile\Http\Controllers\ProfileController;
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

// Public Routes (no authentication required)
Route::get('/public/categories', [PublicCategoryController::class, 'index'])->name('categories.public.index');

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

    // Profile routes
    Route::get('/me/profile', [ProfileController::class, 'show'])->name('profile.show');
    Route::put('/me/profile', [ProfileController::class, 'update'])->name('profile.update');

    // Experience routes
    Route::get('/me/experiences', [ProfileController::class, 'indexExperiences'])->name('experiences.index');
    Route::post('/me/experiences', [ProfileController::class, 'storeExperience'])->name('experiences.store');
    Route::put('/me/experiences/{experienceId}', [ProfileController::class, 'updateExperience'])->name('experiences.update');
    Route::delete('/me/experiences/{experienceId}', [ProfileController::class, 'destroyExperience'])->name('experiences.destroy');

    // Education routes
    Route::get('/me/educations', [EducationController::class, 'index'])->name('educations.index');
    Route::post('/me/educations', [EducationController::class, 'store'])->name('educations.store');
    Route::put('/me/educations/{educationId}', [EducationController::class, 'update'])->name('educations.update');
    Route::delete('/me/educations/{educationId}', [EducationController::class, 'destroy'])->name('educations.destroy');

});
