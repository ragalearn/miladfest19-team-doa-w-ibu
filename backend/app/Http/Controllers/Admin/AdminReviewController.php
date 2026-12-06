<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\EducationProgram;
use App\Models\Industry;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\WorkplaceType;
use App\Modules\Shared\Http\Responses\ApiResponse;
use App\Modules\Shared\Services\AuditLogger;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminReviewController extends Controller
{
    private AuditLogger $auditLogger;

    private const ENTITY_MAP = [
        'occupation_category' => OccupationCategory::class,
        'occupation_subcategory' => OccupationSubcategory::class,
        'occupation_group' => OccupationGroup::class,
        'occupation' => Occupation::class,
        'education_program' => EducationProgram::class,
        'industry' => Industry::class,
        'workplace_type' => WorkplaceType::class,
    ];

    private const VALID_STATUSES = ['draft', '', 'review', 'approved', 'published', 'archived'];

    private const PARENT_RELATIONS = [
        OccupationSubcategory::class => ['category', OccupationCategory::class, 'occupation_category'],
        OccupationGroup::class => ['occupationGroups', OccupationSubcategory::class, 'occupation_subcategory'],
        Occupation::class => ['groups', OccupationGroup::class, 'occupation_group'],
    ];

    public function __construct(AuditLogger $auditLogger)
    {
        $this->auditLogger = $auditLogger;
    }

    public function pending(Request $request)
    {
        $perPage = $request->query('per_page', 20);
        if (! filter_var($perPage, FILTER_VALIDATE_INT) || (int) $perPage < 1 || (int) $perPage > 100) {
            return ApiResponse::error(
                'Nilai per_page tidak valid.',
                ['per_page' => ['per_page harus antara 1 dan 100.']],
                422
            );
        }

        $page = $request->query('page', 1);
        if (! filter_var($page, FILTER_VALIDATE_INT) || (int) $page < 1) {
            return ApiResponse::error(
                'Nilai halaman tidak valid.',
                ['page' => ['Halaman minimal 1.']],
                422
            );
        }

        $entityType = $request->query('entity_type');

        $results = [];

        foreach (self::ENTITY_MAP as $type => $modelClass) {
            if ($entityType !== null && $entityType !== '' && $entityType !== $type) {
                continue;
            }

            $query = $modelClass::whereIn('publication_status', ['draft', 'review', 'approved'])
                ->orderBy('code')
                ->get();

            foreach ($query as $item) {
                $results[] = [
                    'entity_type' => $type,
                    'entity_id' => $item->id,
                    'code' => $item->code,
                    'name' => $item->name,
                    'publication_status' => $item->publication_status,
                ];
            }
        }

        usort($results, fn ($a, $b) => strcmp($a['code'], $b['code']));

        $total = count($results);
        $offset = ((int) $page - 1) * (int) $perPage;
        $paginated = array_slice($results, $offset, (int) $perPage);

        return ApiResponse::success(
            $paginated,
            'Daftar konten menunggu review berhasil diambil',
            [
                'current_page' => (int) $page,
                'per_page' => (int) $perPage,
                'total' => $total,
                'last_page' => (int) ceil($total / (int) $perPage),
            ]
        );
    }

    public function submit(Request $request, string $entityType, int $id)
    {
        $modelClass = self::ENTITY_MAP[$entityType] ?? null;

        if (! $modelClass) {
            return ApiResponse::error(
                'Tipe entitas tidak valid.',
                ['entity_type' => ['Tipe entitas tidak valid.']],
                422
            );
        }

        $entity = $modelClass::find($id);

        if (! $entity) {
            return ApiResponse::error(
                'Entitas tidak ditemukan.',
                [],
                404
            );
        }

        if ($entity->publication_status !== 'draft') {
            return ApiResponse::error(
                'Hanya konten dengan status draft yang dapat diajukan ke review.',
                ['publication_status' => ['Hanya konten dengan status draft yang dapat diajukan ke review.']],
                422
            );
        }

        $entity = DB::transaction(function () use ($request, $entity, $id, $entityType) {
            $oldValues = $entity->getAttributes();
            $entity->update(['publication_status' => 'review']);

            $this->auditLogger->log(
                'submit_review',
                $entityType,
                $id,
                $oldValues,
                ['publication_status' => 'review'],
                $request->user()->id,
                $request
            );

            return $entity->fresh();
        });

        return ApiResponse::success(
            $entity,
            'Konten berhasil diajukan ke review'
        );
    }

    public function approve(Request $request, string $entityType, int $id)
    {
        $modelClass = self::ENTITY_MAP[$entityType] ?? null;

        if (! $modelClass) {
            return ApiResponse::error(
                'Tipe entitas tidak valid.',
                ['entity_type' => ['Tipe entitas tidak valid.']],
                422
            );
        }

        $entity = $modelClass::find($id);

        if (! $entity) {
            return ApiResponse::error(
                'Entitas tidak ditemukan.',
                [],
                404
            );
        }

        if ($entity->publication_status !== 'review') {
            return ApiResponse::error(
                'Hanya konten dengan status review yang dapat disetujui.',
                ['publication_status' => ['Hanya konten dengan status review yang dapat disetujui.']],
                422
            );
        }

        $entity = DB::transaction(function () use ($request, $entity, $id, $entityType) {
            $oldValues = $entity->getAttributes();
            $entity->update(['publication_status' => 'approved']);

            $this->auditLogger->log(
                'approve',
                $entityType,
                $id,
                $oldValues,
                ['publication_status' => 'approved'],
                $request->user()->id,
                $request
            );

            return $entity->fresh();
        });

        return ApiResponse::success(
            $entity,
            'Konten berhasil disetujui'
        );
    }

    public function publish(Request $request, string $entityType, int $id)
    {
        $modelClass = self::ENTITY_MAP[$entityType] ?? null;

        if (! $modelClass) {
            return ApiResponse::error(
                'Tipe entitas tidak valid.',
                ['entity_type' => ['Tipe entitas tidak valid.']],
                422
            );
        }

        $entity = $modelClass::find($id);

        if (! $entity) {
            return ApiResponse::error(
                'Entitas tidak ditemukan.',
                [],
                404
            );
        }

        if (! in_array($entity->publication_status, ['review', 'approved'], true)) {
            return ApiResponse::error(
                'Hanya konten dengan status review atau approved yang dapat dipublikasikan.',
                ['publication_status' => ['Konten harus melalui tahap review sebelum dipublikasikan.']],
                422
            );
        }

        // Publication inheritance checks
        if ($entity instanceof OccupationSubcategory) {
            $category = $entity->category;
            if (! $category || $category->publication_status !== 'published') {
                return ApiResponse::error(
                    'Subkategori tidak dapat dipublikasikan karena kategori induk belum dipublikasikan.',
                    ['publication_status' => ['Kategori induk belum dipublikasikan.']],
                    422
                );
            }
        }

        if ($entity instanceof OccupationGroup) {
            $subcategory = $entity->subcategory;
            if (! $subcategory || $subcategory->publication_status !== 'published') {
                return ApiResponse::error(
                    'Grup tidak dapat dipublikasikan karena subkategori induk belum dipublikasikan.',
                    ['publication_status' => ['Subkategori induk belum dipublikasikan.']],
                    422
                );
            }
        }

        if ($entity instanceof Occupation) {
            $groupId = $entity->group_id;
            $group = \App\Models\OccupationGroup::find($groupId);
            if (! $group || $group->publication_status !== 'published') {
                return ApiResponse::error(
                    'Profesi tidak dapat dipublikasikan karena grup induk belum dipublikasikan.',
                    ['publication_status' => ['Grup induk belum dipublikasikan.']],
                    422
                );
            }
        }

        if ($entity instanceof WorkplaceType) {
            $industry = $entity->industry;
            if (! $industry || $industry->publication_status !== 'published') {
                return ApiResponse::error(
                    'Tipe tempat kerja tidak dapat dipublikasikan karena industri induk belum dipublikasikan.',
                    ['publication_status' => ['Industri induk belum dipublikasikan.']],
                    422
                );
            }
        }

        $entity = DB::transaction(function () use ($request, $entity, $id, $entityType) {
            $oldValues = $entity->getAttributes();
            $entity->update(['publication_status' => 'published']);

            $this->auditLogger->log(
                'publish',
                $entityType,
                $id,
                $oldValues,
                ['publication_status' => 'published'],
                $request->user()->id,
                $request
            );

            return $entity->fresh();
        });

        return ApiResponse::success(
            $entity,
            'Konten berhasil dipublikasikan'
        );
    }

    public function reject(Request $request, string $entityType, int $id)
    {
        $modelClass = self::ENTITY_MAP[$entityType] ?? null;

        if (! $modelClass) {
            return ApiResponse::error(
                'Tipe entitas tidak valid.',
                ['entity_type' => ['Tipe entitas tidak valid.']],
                422
            );
        }

        $entity = $modelClass::find($id);

        if (! $entity) {
            return ApiResponse::error(
                'Entitas tidak ditemukan.',
                [],
                404
            );
        }

        if ($entity->publication_status !== 'review') {
            return ApiResponse::error(
                'Hanya konten dengan status review yang dapat ditolak.',
                ['publication_status' => ['Hanya konten dengan status review yang dapat ditolak.']],
                422
            );
        }

        $reason = $request->input('reason');

        if (! $reason || trim($reason) === '') {
            return ApiResponse::error(
                'Alasan penolakan wajib diisi.',
                ['reason' => ['Alasan penolakan wajib diisi.']],
                422
            );
        }

        $entity = DB::transaction(function () use ($request, $entity, $id, $reason, $entityType) {
            $oldValues = $entity->getAttributes();
            $entity->update(['publication_status' => 'draft']);

            $this->auditLogger->log(
                'reject',
                $entityType,
                $id,
                $oldValues,
                ['publication_status' => 'draft', 'rejection_reason' => $reason],
                $request->user()->id,
                $request
            );

            return $entity->fresh();
        });

        return ApiResponse::success(
            $entity,
            'Konten ditolak dan dikembalikan ke draft'
        );
    }

    public function archive(Request $request, string $entityType, int $id)
    {
        $modelClass = self::ENTITY_MAP[$entityType] ?? null;

        if (! $modelClass) {
            return ApiResponse::error(
                'Tipe entitas tidak valid.',
                ['entity_type' => ['Tipe entitas tidak valid.']],
                422
            );
        }

        $entity = $modelClass::find($id);

        if (! $entity) {
            return ApiResponse::error(
                'Entitas tidak ditemukan.',
                [],
                404
            );
        }

        if ($entity->publication_status !== 'published') {
            return ApiResponse::error(
                'Hanya konten dengan status published yang dapat diarsipkan.',
                ['publication_status' => ['Hanya konten dengan status published yang dapat diarsipkan.']],
                422
            );
        }

        // Check if parent has published children that would be orphaned
        if ($entity instanceof OccupationCategory) {
            $publishedSubcategories = $entity->subcategories()->where('publication_status', 'published')->count();
            if ($publishedSubcategories > 0) {
                return ApiResponse::error(
                    'Kategori tidak dapat diarsipkan karena masih memiliki subkategori yang dipublikasikan.',
                    ['publication_status' => ['Masih ada subkategori yang dipublikasikan.']],
                    409
                );
            }
        }

        if ($entity instanceof OccupationSubcategory) {
            $publishedGroups = $entity->occupationGroups()->where('publication_status', 'published')->count();
            if ($publishedGroups > 0) {
                return ApiResponse::error(
                    'Subkategori tidak dapat diarsipkan karena masih memiliki grup yang dipublikasikan.',
                    ['publication_status' => ['Masih ada grup yang dipublikasikan.']],
                    409
                );
            }
        }

        if ($entity instanceof OccupationGroup) {
            $publishedOccupations = \App\Models\Occupation::where('group_id', $entity->id)
                ->where('publication_status', 'published')
                ->count();
            if ($publishedOccupations > 0) {
                return ApiResponse::error(
                    'Grup tidak dapat diarsipkan karena masih memiliki profesi yang dipublikasikan.',
                    ['publication_status' => ['Masih ada profesi yang dipublikasikan.']],
                    409
                );
            }
        }

        if ($entity instanceof Industry) {
            $publishedWorkplaceTypes = WorkplaceType::where('industry_id', $entity->id)
                ->where('publication_status', 'published')
                ->count();
            if ($publishedWorkplaceTypes > 0) {
                return ApiResponse::error(
                    'Industri tidak dapat diarsipkan karena masih memiliki tipe tempat kerja yang dipublikasikan.',
                    ['publication_status' => ['Masih ada tipe tempat kerja yang dipublikasikan.']],
                    409
                );
            }
        }

        $entity = DB::transaction(function () use ($request, $entity, $id, $entityType) {
            $oldValues = $entity->getAttributes();
            $entity->update(['publication_status' => 'archived']);

            $this->auditLogger->log(
                'archive',
                $entityType,
                $id,
                $oldValues,
                ['publication_status' => 'archived'],
                $request->user()->id,
                $request
            );

            return $entity->fresh();
        });

        return ApiResponse::success(
            $entity,
            'Konten berhasil diarsipkan'
        );
    }

    // ---------- Alias untuk path yang lebih sederhana (frontend kompatibel) ----------

    public function approveCategory(Request $request, int $id)
    {
        return $this->approve($request, 'occupation_category', $id);
    }

    public function rejectCategory(Request $request, int $id)
    {
        return $this->reject($request, 'occupation_category', $id);
    }

    public function archiveCategory(Request $request, int $id)
    {
        return $this->archive($request, 'occupation_category', $id);
    }

    public function archiveOccupation(Request $request, int $id)
    {
        return $this->archive($request, 'occupation', $id);
    }

    public function archiveEducationProgram(Request $request, int $id)
    {
        return $this->archive($request, 'education_program', $id);
    }

    public function archiveIndustry(Request $request, int $id)
    {
        return $this->archive($request, 'industry', $id);
    }

    public function archiveWorkplaceType(Request $request, int $id)
    {
        return $this->archive($request, 'workplace_type', $id);
    }
}
