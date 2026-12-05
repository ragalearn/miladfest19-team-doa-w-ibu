<?php

use App\Http\Controllers\Api\V1\AdminGuideController;
use App\Http\Controllers\Api\V1\AdminLearningResourceController;
use App\Http\Controllers\Api\V1\AdminRoadmapController;
use App\Http\Controllers\Api\V1\AiController;
use App\Http\Controllers\Api\V1\ExplorationController;
use App\Http\Controllers\Api\V1\GuideController;
use App\Http\Controllers\Api\V1\MatchingController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\RoadmapController;
use App\Http\Controllers\Api\V1\SavedCareerController;
use App\Http\Controllers\Api\V1\SkillGapController;
use App\Http\Middleware\Be02AdminOnly;
use Illuminate\Support\Facades\Route;

/*
 | Rute BE-02. Daftarkan dari routes/api.php (milik BE-01) dengan SATU baris:
 |     require __DIR__.'/be02_api.php';
 | Semua rute di bawah memerlukan auth:sanctum (mode token/cookie final = API-OD-01, milik BE-01).
 | Prefix /api berasal dari routes/api.php (BE-01); tidak ada prefix v1. Path bersifat usulan sampai kontrak endpoint G1 §5 diisi.
 */
Route::middleware('auth:sanctum')->group(function () {
    // Profil & data user
    Route::get('me/profile', [ProfileController::class, 'show']);
    Route::put('me/profile', [ProfileController::class, 'upsertProfile']);
    Route::get('me/readiness', [ProfileController::class, 'readiness']);
    Route::put('me/skills', [ProfileController::class, 'syncSkills']);
    Route::delete('me/skills/{skillId}', [ProfileController::class, 'deleteSkill'])->whereNumber('skillId');
    Route::put('me/work-preferences', [ProfileController::class, 'syncPreferences']);
    $res = 'educations|experiences|interests';
    Route::get('me/{resource}', [ProfileController::class, 'index'])->where('resource', $res);
    Route::post('me/{resource}', [ProfileController::class, 'store'])->where('resource', $res);
    Route::put('me/{resource}/{id}', [ProfileController::class, 'update'])->where('resource', $res)->whereNumber('id');
    Route::delete('me/{resource}/{id}', [ProfileController::class, 'destroy'])->where('resource', $res)->whereNumber('id');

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
    // API Admin (opsional): aktif hanya jika CP_ADMIN_API_ENABLED=true DAN Gate 'manage-be02-content' (dari BE-01) mengizinkan.
    Route::prefix('admin')->middleware(Be02AdminOnly::class)->group(function () {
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
});
