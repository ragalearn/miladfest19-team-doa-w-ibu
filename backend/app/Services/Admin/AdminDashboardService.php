<?php

namespace App\Services\Admin;

use App\Models\EducationProgram;
use App\Models\Industry;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\Skill;
use App\Models\WorkplaceType;

class AdminDashboardService
{
    private const REVIEWABLE_STATUSES = ['draft', 'review', 'approved'];

    private const ENTITY_MODELS = [
        'occupation_category' => OccupationCategory::class,
        'occupation_subcategory' => OccupationSubcategory::class,
        'occupation_group' => OccupationGroup::class,
        'occupation' => Occupation::class,
        'education_program' => EducationProgram::class,
        'industry' => Industry::class,
        'workplace_type' => WorkplaceType::class,
    ];

    public function summary(): array
    {
        $publishedOccupations = Occupation::where('publication_status', 'published')->count();
        $activeSkills = Skill::count();

        $pendingReviews = $this->pendingReviews();
        $draftItems = $this->draftItemsCount();

        return [
            'counts' => [
                'published_occupations' => (int) $publishedOccupations,
                'pending_reviews' => (int) $pendingReviews['count'],
                'draft_items' => (int) $draftItems,
                'active_skills' => (int) $activeSkills,
            ],
            'pending_reviews' => $pendingReviews['items'],
        ];
    }

    private function pendingReviews(): array
    {
        $items = [];

        foreach (self::ENTITY_MODELS as $entityType => $modelClass) {
            $models = $modelClass::whereIn('publication_status', self::REVIEWABLE_STATUSES)
                ->orderBy('code')
                ->get();

            foreach ($models as $model) {
                $items[] = [
                    'id' => $model->id,
                    'entity_type' => $entityType,
                    'entity_id' => $model->id,
                    'entity_name' => $model->name,
                    'status' => $model->publication_status,
                    'submitted_by' => null,
                    'submitted_at' => null,
                    'reviewer_note' => null,
                ];
            }
        }

        usort($items, fn ($a, $b) => strcmp($a['entity_name'], $b['entity_name']));

        return [
            'count' => count($items),
            'items' => array_slice($items, 0, 10),
        ];
    }

    private function draftItemsCount(): int
    {
        $count = 0;

        foreach (self::ENTITY_MODELS as $modelClass) {
            $count += $modelClass::where('publication_status', 'draft')->count();
        }

        return $count;
    }
}
