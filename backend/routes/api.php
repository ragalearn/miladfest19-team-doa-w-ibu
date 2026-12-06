<?php

use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminCategoryController;
use App\Http\Controllers\Admin\AdminDataSourceController;
use App\Http\Controllers\Admin\AdminGroupController;
use App\Http\Controllers\Admin\AdminOccupationController;
use App\Http\Controllers\Admin\AdminOccupationSkillController;
use App\Http\Controllers\Admin\AdminReviewController;
use App\Http\Controllers\Admin\AdminAuditLogController;
use App\Http\Controllers\Admin\AdminImportController;
use App\Http\Controllers\Admin\AdminSkillController;
use App\Http\Controllers\Admin\AdminSubcategoryController;
use App\Http\Controllers\Admin\AdminEducationProgramController;
use App\Http\Controllers\Admin\AdminIndustryController;
use App\Http\Controllers\Admin\AdminOccupationEducationController;
use App\Http\Controllers\Admin\AdminOccupationWorkplaceController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Admin\AdminWorkplaceTypeController;
use App\Http\Controllers\PublicCategoryController;
use App\Http\Controllers\PublicOccupationController;
use App\Modules\Auth\Http\Controllers\AuthController;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\UserProfile\Http\Controllers\EducationController;
use App\Modules\UserProfile\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\ProfileController as Be02ProfileController;
use App\Http\Controllers\Api\V1\ExplorationController;
use App\Http\Controllers\Api\V1\MatchingController;
use App\Http\Controllers\Api\V1\SkillGapController;
use App\Http\Controllers\Api\V1\GuideController;
use App\Http\Controllers\Api\V1\SavedCareerController;
use App\Http\Controllers\Api\V1\RoadmapController;
use App\Http\Controllers\Api\V1\AiController;
use App\Http\Middleware\Be02AdminOnly;
use App\Http\Controllers\Api\V1\AdminGuideController;
use App\Http\Controllers\Api\V1\AdminLearningResourceController;
use App\Http\Controllers\Api\V1\AdminRoadmapController;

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
Route::get('/public/categories/{category}/children', [PublicCategoryController::class, 'children'])->name('categories.public.children');
Route::get('/public/subcategories/{subcategory}/groups', [PublicCategoryController::class, 'groups'])->name('subcategories.public.groups');
Route::get('/public/occupations', [PublicOccupationController::class, 'index'])->name('occupations.public.index');
Route::get('/public/occupations/{slug}', [PublicOccupationController::class, 'showBySlug'])->name('occupations.public.show');

// Supporting master-data reads used by U11/U12. These are public and only
// expose rows whose occupation and master relations are Published.
Route::get('/occupations/{occupationId}/education-paths', [PublicOccupationController::class, 'educationPaths'])
    ->whereNumber('occupationId')
    ->name('occupations.education-paths');
Route::get('/occupations/{occupationId}/workplaces', [PublicOccupationController::class, 'workplaces'])
    ->whereNumber('occupationId')
    ->name('occupations.workplaces');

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
    Route::post('/categories/{category}/archive', [AdminReviewController::class, 'archiveCategory'])->name('admin.categories.archive');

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
    Route::post('/occupations/{occupation}/archive', [AdminReviewController::class, 'archiveOccupation'])->name('admin.occupations.archive');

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

    // Education Programs (A07) - legacy alias
    Route::get('/education-programs', [AdminEducationProgramController::class, 'index'])->name('admin.master-data.education-programs.index');
    Route::get('/education-programs/{educationProgram}', [AdminEducationProgramController::class, 'show'])->name('admin.master-data.education-programs.show');
    Route::post('/education-programs', [AdminEducationProgramController::class, 'store'])->name('admin.master-data.education-programs.store');
    Route::put('/education-programs/{educationProgram}', [AdminEducationProgramController::class, 'update'])->name('admin.master-data.education-programs.update');
    Route::post('/education-programs/{educationProgram}/archive', [AdminReviewController::class, 'archiveEducationProgram'])->name('admin.master-data.education-programs.archive');

    // Occupation-Educations (A07) - no canonical DOC-04 endpoint; managed as a relation
    Route::get('/occupation-educations', [AdminOccupationEducationController::class, 'index'])->name('admin.master-data.occupation-educations.index');
    Route::get('/occupation-educations/{occupationEducation}', [AdminOccupationEducationController::class, 'show'])->name('admin.master-data.occupation-educations.show');
    Route::post('/occupation-educations', [AdminOccupationEducationController::class, 'store'])->name('admin.master-data.occupation-educations.store');
    Route::put('/occupation-educations/{occupationEducation}', [AdminOccupationEducationController::class, 'update'])->name('admin.master-data.occupation-educations.update');
    Route::delete('/occupation-educations/{occupationEducation}', [AdminOccupationEducationController::class, 'destroy'])->name('admin.master-data.occupation-educations.destroy');

    // Industries (A08) - legacy alias
    Route::get('/industries', [AdminIndustryController::class, 'index'])->name('admin.master-data.industries.index');
    Route::get('/industries/{industry}', [AdminIndustryController::class, 'show'])->name('admin.master-data.industries.show');
    Route::post('/industries', [AdminIndustryController::class, 'store'])->name('admin.master-data.industries.store');
    Route::put('/industries/{industry}', [AdminIndustryController::class, 'update'])->name('admin.master-data.industries.update');
    Route::post('/industries/{industry}/archive', [AdminReviewController::class, 'archiveIndustry'])->name('admin.master-data.industries.archive');

    // Workplace Types (A08) - legacy alias
    Route::get('/workplace-types', [AdminWorkplaceTypeController::class, 'index'])->name('admin.master-data.workplace-types.index');
    Route::get('/workplace-types/{workplaceType}', [AdminWorkplaceTypeController::class, 'show'])->name('admin.master-data.workplace-types.show');
    Route::post('/workplace-types', [AdminWorkplaceTypeController::class, 'store'])->name('admin.master-data.workplace-types.store');
    Route::put('/workplace-types/{workplaceType}', [AdminWorkplaceTypeController::class, 'update'])->name('admin.master-data.workplace-types.update');
    Route::post('/workplace-types/{workplaceType}/archive', [AdminReviewController::class, 'archiveWorkplaceType'])->name('admin.master-data.workplace-types.archive');

    // Occupation-Workplaces (A09) - legacy alias
    Route::get('/occupation-workplaces', [AdminOccupationWorkplaceController::class, 'index'])->name('admin.master-data.occupation-workplaces.index');
    Route::get('/occupation-workplaces/{occupationWorkplace}', [AdminOccupationWorkplaceController::class, 'show'])->name('admin.master-data.occupation-workplaces.show');
    Route::post('/occupation-workplaces', [AdminOccupationWorkplaceController::class, 'store'])->name('admin.master-data.occupation-workplaces.store');
    Route::put('/occupation-workplaces/{occupationWorkplace}', [AdminOccupationWorkplaceController::class, 'update'])->name('admin.master-data.occupation-workplaces.update');
    Route::delete('/occupation-workplaces/{occupationWorkplace}', [AdminOccupationWorkplaceController::class, 'destroy'])->name('admin.master-data.occupation-workplaces.destroy');

});

// A07-A09 canonical Admin routes (DOC-04)
Route::middleware([
    'auth:sanctum',
    'role:admin',
])->prefix('/admin')->group(function () {

    // Education Programs (A07)
    Route::get('/education-programs', [AdminEducationProgramController::class, 'index'])->name('admin.education-programs.index');
    Route::get('/education-programs/{educationProgram}', [AdminEducationProgramController::class, 'show'])->name('admin.education-programs.show');
    Route::post('/education-programs', [AdminEducationProgramController::class, 'store'])->name('admin.education-programs.store');
    Route::put('/education-programs/{educationProgram}', [AdminEducationProgramController::class, 'update'])->name('admin.education-programs.update');
    Route::post('/education-programs/{educationProgram}/archive', [AdminReviewController::class, 'archiveEducationProgram'])->name('admin.education-programs.archive');

    // Industries (A08)
    Route::get('/industries', [AdminIndustryController::class, 'index'])->name('admin.industries.index');
    Route::get('/industries/{industry}', [AdminIndustryController::class, 'show'])->name('admin.industries.show');
    Route::post('/industries', [AdminIndustryController::class, 'store'])->name('admin.industries.store');
    Route::put('/industries/{industry}', [AdminIndustryController::class, 'update'])->name('admin.industries.update');
    Route::post('/industries/{industry}/archive', [AdminReviewController::class, 'archiveIndustry'])->name('admin.industries.archive');

    // Workplace Types (A08)
    Route::get('/workplace-types', [AdminWorkplaceTypeController::class, 'index'])->name('admin.workplace-types.index');
    Route::get('/workplace-types/{workplaceType}', [AdminWorkplaceTypeController::class, 'show'])->name('admin.workplace-types.show');
    Route::post('/workplace-types', [AdminWorkplaceTypeController::class, 'store'])->name('admin.workplace-types.store');
    Route::put('/workplace-types/{workplaceType}', [AdminWorkplaceTypeController::class, 'update'])->name('admin.workplace-types.update');
    Route::post('/workplace-types/{workplaceType}/archive', [AdminReviewController::class, 'archiveWorkplaceType'])->name('admin.workplace-types.archive');

    // Occupation-Workplace mappings (A09)
    Route::get('/occupation-workplace-mappings', [AdminOccupationWorkplaceController::class, 'index'])->name('admin.occupation-workplace-mappings.index');
    Route::get('/occupation-workplace-mappings/{occupationWorkplace}', [AdminOccupationWorkplaceController::class, 'show'])->name('admin.occupation-workplace-mappings.show');
    Route::post('/occupation-workplace-mappings', [AdminOccupationWorkplaceController::class, 'store'])->name('admin.occupation-workplace-mappings.store');
    Route::put('/occupation-workplace-mappings/{occupationWorkplace}', [AdminOccupationWorkplaceController::class, 'update'])->name('admin.occupation-workplace-mappings.update');
    Route::delete('/occupation-workplace-mappings/{occupationWorkplace}', [AdminOccupationWorkplaceController::class, 'destroy'])->name('admin.occupation-workplace-mappings.destroy');

    // DOC-04 canonical aliases (keep /admin/master-data for backward compatibility)
    // Categories
    Route::get('/categories', [AdminCategoryController::class, 'index'])->name('admin.categories.canonical.index');
    Route::get('/categories/{category}', [AdminCategoryController::class, 'show'])->name('admin.categories.canonical.show');
    Route::post('/categories', [AdminCategoryController::class, 'store'])->name('admin.categories.canonical.store');
    Route::put('/categories/{category}', [AdminCategoryController::class, 'update'])->name('admin.categories.canonical.update');
    Route::post('/categories/{category}/archive', [AdminReviewController::class, 'archiveCategory'])->name('admin.categories.canonical.archive');

    // Subcategories
    Route::get('/subcategories', [AdminSubcategoryController::class, 'index'])->name('admin.subcategories.canonical.index');
    Route::get('/subcategories/{subcategory}', [AdminSubcategoryController::class, 'show'])->name('admin.subcategories.canonical.show');
    Route::post('/subcategories', [AdminSubcategoryController::class, 'store'])->name('admin.subcategories.canonical.store');
    Route::put('/subcategories/{subcategory}', [AdminSubcategoryController::class, 'update'])->name('admin.subcategories.canonical.update');

    // Occupation Groups
    Route::get('/occupation-groups', [AdminGroupController::class, 'index'])->name('admin.occupation-groups.canonical.index');
    Route::get('/occupation-groups/{group}', [AdminGroupController::class, 'show'])->name('admin.occupation-groups.canonical.show');
    Route::post('/occupation-groups', [AdminGroupController::class, 'store'])->name('admin.occupation-groups.canonical.store');
    Route::put('/occupation-groups/{group}', [AdminGroupController::class, 'update'])->name('admin.occupation-groups.canonical.update');

    // Occupations
    Route::get('/occupations', [AdminOccupationController::class, 'index'])->name('admin.occupations.canonical.index');
    Route::get('/occupations/{occupation}', [AdminOccupationController::class, 'show'])->name('admin.occupations.canonical.show');
    Route::post('/occupations', [AdminOccupationController::class, 'store'])->name('admin.occupations.canonical.store');
    Route::put('/occupations/{occupation}', [AdminOccupationController::class, 'update'])->name('admin.occupations.canonical.update');
    Route::post('/occupations/{occupation}/archive', [AdminReviewController::class, 'archiveOccupation'])->name('admin.occupations.canonical.archive');

    // Skills
    Route::get('/skills', [AdminSkillController::class, 'index'])->name('admin.skills.canonical.index');
    Route::get('/skills/{skill}', [AdminSkillController::class, 'show'])->name('admin.skills.canonical.show');
    Route::post('/skills', [AdminSkillController::class, 'store'])->name('admin.skills.canonical.store');
    Route::put('/skills/{skill}', [AdminSkillController::class, 'update'])->name('admin.skills.canonical.update');
    Route::delete('/skills/{skill}', [AdminSkillController::class, 'destroy'])->name('admin.skills.canonical.destroy');

});

// BE-02 Career Intelligence routes (unique endpoints; BE-01 owns profile/education/experience)
Route::middleware('auth:sanctum')->group(function () {
    // Profile extensions
    Route::get('me/readiness', [Be02ProfileController::class, 'readiness']);
    Route::post('readiness/analyses', [Be02ProfileController::class, 'storeReadinessAnalysis']);
    Route::get('me/skills', [Be02ProfileController::class, 'getSkills']);
    Route::post('me/skills', [Be02ProfileController::class, 'storeSkill']);
    Route::put('me/skills', [Be02ProfileController::class, 'syncSkills']);
    Route::put('me/skills/{id}', [Be02ProfileController::class, 'updateSkill'])->whereNumber('id');
    Route::delete('me/skills/{skillId}', [Be02ProfileController::class, 'deleteSkill'])->whereNumber('skillId');
    Route::put('me/work-preferences', [Be02ProfileController::class, 'syncPreferences']);
    Route::get('me/{resource}', [Be02ProfileController::class, 'index'])->where('resource', 'interests');
    Route::post('me/{resource}', [Be02ProfileController::class, 'store'])->where('resource', 'interests');
    Route::put('me/{resource}/{id}', [Be02ProfileController::class, 'update'])->where('resource', 'interests')->whereNumber('id');
    Route::delete('me/{resource}/{id}', [Be02ProfileController::class, 'destroy'])->where('resource', 'interests')->whereNumber('id');

    // Analysis history
    Route::get('me/analysis-history', [Be02ProfileController::class, 'analysisHistory']);
    Route::get('me/analysis-history/{id}', [Be02ProfileController::class, 'analysisSnapshot'])->where('id', '.+');

    // Eksplorasi, matching, skill gap
    Route::post('exploration-sessions', [ExplorationController::class, 'store']);
    Route::get('exploration-sessions/{id}', [ExplorationController::class, 'show'])->whereNumber('id');
    Route::post('matching/runs', [MatchingController::class, 'store']);
    Route::get('matching/runs', [MatchingController::class, 'index']);
    Route::get('matching/runs/{id}', [MatchingController::class, 'show'])->whereNumber('id');
    Route::post('skill-gap', [SkillGapController::class, 'store']);
    Route::get('skill-gap/{id}', [SkillGapController::class, 'show'])->whereNumber('id');
    Route::get('skill-guides', [GuideController::class, 'index']);

    // Saved careers
    Route::get('saved-careers', [SavedCareerController::class, 'index']);
    Route::post('saved-careers', [SavedCareerController::class, 'store']);
    Route::delete('saved-careers/{occupationId}', [SavedCareerController::class, 'destroy'])->whereNumber('occupationId');

    // Roadmap
    Route::get('roadmaps', [RoadmapController::class, 'templates']);
    Route::get('roadmaps/{id}', [RoadmapController::class, 'template'])->whereNumber('id');
    Route::get('me/roadmaps', [RoadmapController::class, 'mine']);
    Route::post('me/roadmaps', [RoadmapController::class, 'start']);
    Route::get('me/roadmaps/{id}', [RoadmapController::class, 'showMine'])->whereNumber('id');
    Route::patch('me/roadmaps/{id}/stages/{stageId}', [RoadmapController::class, 'updateProgress'])->whereNumber(['id', 'stageId']);

    // AI (fallback jujur)
    Route::get('ai/conversations', [AiController::class, 'index']);
    Route::post('ai/conversations', [AiController::class, 'store']);
    Route::get('ai/conversations/{id}', [AiController::class, 'show'])->whereNumber('id');
    Route::post('ai/conversations/{id}/messages', [AiController::class, 'message'])->whereNumber('id');
});

// API Admin (opsional): aktif hanya jika Gate 'manage-be02-content' mengizinkan
Route::middleware(['auth:sanctum', Be02AdminOnly::class])->prefix('admin')->group(function () {
    Route::get('skill-guides', [AdminGuideController::class, 'index']);
    Route::post('skill-guides', [AdminGuideController::class, 'store']);
    Route::get('skill-guides/{id}', [AdminGuideController::class, 'show'])->whereNumber('id');
    Route::put('skill-guides/{id}', [AdminGuideController::class, 'update'])->whereNumber('id');
    Route::delete('skill-guides/{id}', [AdminGuideController::class, 'destroy'])->whereNumber('id');

    Route::get('learning-resources', [AdminLearningResourceController::class, 'index']);
    Route::post('learning-resources', [AdminLearningResourceController::class, 'store']);
    Route::get('learning-resources/{id}', [AdminLearningResourceController::class, 'show'])->whereNumber('id');
    Route::put('learning-resources/{id}', [AdminLearningResourceController::class, 'update'])->whereNumber('id');
    Route::delete('learning-resources/{id}', [AdminLearningResourceController::class, 'destroy'])->whereNumber('id');

    Route::get('roadmaps', [AdminRoadmapController::class, 'index']);
    Route::post('roadmaps', [AdminRoadmapController::class, 'store']);
    Route::get('roadmaps/{id}', [AdminRoadmapController::class, 'show'])->whereNumber('id');
    Route::put('roadmaps/{id}', [AdminRoadmapController::class, 'update'])->whereNumber('id');
    Route::delete('roadmaps/{id}', [AdminRoadmapController::class, 'destroy'])->whereNumber('id');
    Route::post('roadmaps/{id}/stages', [AdminRoadmapController::class, 'storeStage'])->whereNumber('id');
    Route::put('roadmaps/{id}/stages/{stageId}', [AdminRoadmapController::class, 'updateStage'])->whereNumber(['id', 'stageId']);
    Route::delete('roadmaps/{id}/stages/{stageId}', [AdminRoadmapController::class, 'destroyStage'])->whereNumber(['id', 'stageId']);
});

// A01 — Admin Dashboard
Route::middleware([
    'auth:sanctum',
    'role:admin',
])->prefix('/admin/dashboard')->group(function () {
    Route::get('/', [AdminDashboardController::class, '__invoke'])->name('admin.dashboard');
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
    Route::get('/', [AdminReviewController::class, 'pending'])->name('admin.review.pending');
    Route::get('/pending', [AdminReviewController::class, 'pending'])->name('admin.review.pending.list');
    Route::post('/{entityType}/{id}/submit', [AdminReviewController::class, 'submit'])->name('admin.review.submit');
    Route::post('/{entityType}/{id}/approve', [AdminReviewController::class, 'approve'])->name('admin.review.approve');
    Route::post('/{entityType}/{id}/publish', [AdminReviewController::class, 'publish'])->name('admin.review.publish');
    Route::post('/{entityType}/{id}/reject', [AdminReviewController::class, 'reject'])->name('admin.review.reject');
    Route::post('/{entityType}/{id}/archive', [AdminReviewController::class, 'archive'])->name('admin.review.archive');

    // Alias untuk kompatibilitas frontend (entityType default = occupation_category)
    Route::post('/{id}/approve', [AdminReviewController::class, 'approveCategory'])->where('id', '[0-9]+');
    Route::post('/{id}/archive', [AdminReviewController::class, 'archiveCategory'])->where('id', '[0-9]+');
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

// A17–A20 — Excel Import
Route::middleware([
    'auth:sanctum',
    'role:admin',
])->prefix('/admin/imports')->group(function () {
    Route::get('/template', [AdminImportController::class, 'template'])->name('admin.imports.template');
    Route::post('/', [AdminImportController::class, 'upload'])->name('admin.imports.upload');
    Route::get('/', [AdminImportController::class, 'history'])->name('admin.imports.history');
    Route::get('/{batchId}', [AdminImportController::class, 'detail'])->name('admin.imports.detail');
    Route::post('/{batchId}/validate', [AdminImportController::class, 'validate'])->name('admin.imports.validate');
    Route::get('/{batchId}/preview', [AdminImportController::class, 'preview'])->name('admin.imports.preview');
    Route::post('/{batchId}/commit', [AdminImportController::class, 'commit'])->name('admin.imports.commit');
    Route::get('/{batchId}/error-report', [AdminImportController::class, 'errorReport'])->name('admin.imports.error-report');
});
