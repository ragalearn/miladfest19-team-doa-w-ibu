<?php

use App\Http\Controllers\Admin\AdminAuditLogController;
use App\Http\Controllers\Admin\AdminCategoryController;
use App\Http\Controllers\Admin\AdminDataSourceController;
use App\Http\Controllers\Admin\AdminGroupController;
use App\Http\Controllers\Admin\AdminOccupationController;
use App\Http\Controllers\Admin\AdminOccupationSkillController;
use App\Http\Controllers\Admin\AdminReviewController;
use App\Http\Controllers\Admin\AdminSkillController;
use App\Http\Controllers\Admin\AdminSubcategoryController;
use App\Http\Controllers\Admin\AdminUserController;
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

// Admin Master Data Routes
Route::middleware([
    'auth:sanctum',
    'role:admin',
])->prefix('/admin/master-data')->group(function () {

    // Categories
    Route::get('/categories', [AdminCategoryController::class, 'index'])->name('admin.categories.index');
    Route::get('/categories/{category}', [AdminCategoryController::class, 'show'])->name('admin.categories.show');
    Route::post('/categories', [AdminCategoryController::class, 'store'])->name('admin.categories.store');
    Route::put('/categories/{category}', [AdminCategoryController::class, 'update'])->name('admin.categories.update');

    // Subcategories
    Route::get('/subcategories', [AdminSubcategoryController::class, 'index'])->name('admin.subcategories.index');
    Route::get('/subcategories/{subcategory}', [AdminSubcategoryController::class, 'show'])->name('admin.subcategories.show');
    Route::post('/subcategories', [AdminSubcategoryController::class, 'store'])->name('admin.subcategories.store');
    Route::put('/subcategories/{subcategory}', [AdminSubcategoryController::class, 'update'])->name('admin.subcategories.update');

    // Groups
    Route::get('/groups', [AdminGroupController::class, 'index'])->name('admin.groups.index');
    Route::get('/groups/{group}', [AdminGroupController::class, 'show'])->name('admin.groups.show');
    Route::post('/groups', [AdminGroupController::class, 'store'])->name('admin.groups.store');
    Route::put('/groups/{group}', [AdminGroupController::class, 'update'])->name('admin.groups.update');

    // Occupations
    Route::get('/occupations', [AdminOccupationController::class, 'index'])->name('admin.occupations.index');
    Route::get('/occupations/{occupation}', [AdminOccupationController::class, 'show'])->name('admin.occupations.show');
    Route::post('/occupations', [AdminOccupationController::class, 'store'])->name('admin.occupations.store');
    Route::put('/occupations/{occupation}', [AdminOccupationController::class, 'update'])->name('admin.occupations.update');

    // Skills
    Route::get('/skills', [AdminSkillController::class, 'index'])->name('admin.skills.index');
    Route::get('/skills/{skill}', [AdminSkillController::class, 'show'])->name('admin.skills.show');
    Route::post('/skills', [AdminSkillController::class, 'store'])->name('admin.skills.store');
    Route::put('/skills/{skill}', [AdminSkillController::class, 'update'])->name('admin.skills.update');
    Route::delete('/skills/{skill}', [AdminSkillController::class, 'destroy'])->name('admin.skills.destroy');

    // Occupation-Skills
    Route::get('/occupation-skills', [AdminOccupationSkillController::class, 'index'])->name('admin.occupation-skills.index');
    Route::get('/occupation-skills/{occupationSkill}', [AdminOccupationSkillController::class, 'show'])->name('admin.occupation-skills.show');
    Route::post('/occupation-skills', [AdminOccupationSkillController::class, 'store'])->name('admin.occupation-skills.store');
    Route::put('/occupation-skills/{occupationSkill}', [AdminOccupationSkillController::class, 'update'])->name('admin.occupation-skills.update');
    Route::delete('/occupation-skills/{occupationSkill}', [AdminOccupationSkillController::class, 'destroy'])->name('admin.occupation-skills.destroy');

});

// A13 — Data Sources & Verification
Route::middleware([
    'auth:sanctum',
    'role:admin',
])->prefix('/admin/data-sources')->group(function () {
    Route::get('/', [AdminDataSourceController::class, 'index'])->name('admin.data-sources.index');
    Route::get('/{dataSource}', [AdminDataSourceController::class, 'show'])->name('admin.data-sources.show');
    Route::post('/', [AdminDataSourceController::class, 'store'])->name('admin.data-sources.store');
    Route::put('/{dataSource}', [AdminDataSourceController::class, 'update'])->name('admin.data-sources.update');
    Route::post('/{dataSource}/verify', [AdminDataSourceController::class, 'verify'])->name('admin.data-sources.verify');
    Route::post('/{dataSource}/reject', [AdminDataSourceController::class, 'reject'])->name('admin.data-sources.reject');
});

// A14 — Review & Publication
Route::middleware([
    'auth:sanctum',
    'role:admin',
])->prefix('/admin/review')->group(function () {
    Route::get('/pending', [AdminReviewController::class, 'pending'])->name('admin.review.pending');
    Route::post('/{entityType}/{id}/submit', [AdminReviewController::class, 'submit'])->name('admin.review.submit');
    Route::post('/{entityType}/{id}/approve', [AdminReviewController::class, 'approve'])->name('admin.review.approve');
    Route::post('/{entityType}/{id}/publish', [AdminReviewController::class, 'publish'])->name('admin.review.publish');
    Route::post('/{entityType}/{id}/reject', [AdminReviewController::class, 'reject'])->name('admin.review.reject');
    Route::post('/{entityType}/{id}/archive', [AdminReviewController::class, 'archive'])->name('admin.review.archive');
});

// A15 — User Management
Route::middleware([
    'auth:sanctum',
    'role:admin',
])->prefix('/admin/users')->group(function () {
    Route::get('/', [AdminUserController::class, 'index'])->name('admin.users.index');
    Route::get('/{id}', [AdminUserController::class, 'show'])->name('admin.users.show');
    Route::put('/{id}/role', [AdminUserController::class, 'updateRole'])->name('admin.users.update-role');
    Route::put('/{id}/status', [AdminUserController::class, 'updateStatus'])->name('admin.users.update-status');
});

// A16 — Audit Logs
Route::middleware([
    'auth:sanctum',
    'role:admin',
])->prefix('/admin/audit-logs')->group(function () {
    Route::get('/', [AdminAuditLogController::class, 'index'])->name('admin.audit-logs.index');
});
