<?php

namespace Database\Seeders;

use App\Models\OccupationCategory;
use App\Models\OccupationSubcategory;
use Illuminate\Database\Seeder;

class TaxonomySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'code' => 'technology',
                'name' => 'Teknologi',
                'description' => 'Bidang teknologi dan informatika',
                'publication_status' => 'published',
                'subcategories' => [
                    [
                        'code' => 'software-engineering',
                        'name' => 'Rekayasa Perangkat Lunak',
                        'publication_status' => 'published',
                    ],
                    [
                        'code' => 'data-science',
                        'name' => 'Ilmu Data',
                        'publication_status' => 'published',
                    ],
                    [
                        'code' => 'cybersecurity',
                        'name' => 'Keamanan Siber',
                        'publication_status' => 'draft',
                    ],
                ],
            ],
            [
                'code' => 'health',
                'name' => 'Kesehatan',
                'description' => 'Bidang kesehatan dan medis',
                'publication_status' => 'published',
                'subcategories' => [
                    [
                        'code' => 'medicine',
                        'name' => 'Kedokteran',
                        'publication_status' => 'published',
                    ],
                    [
                        'code' => 'nursing',
                        'name' => 'Keperawatan',
                        'publication_status' => 'draft',
                    ],
                ],
            ],
            [
                'code' => 'education',
                'name' => 'Pendidikan',
                'description' => 'Bidang pendidikan dan pengajaran',
                'publication_status' => 'review',
                'subcategories' => [
                    [
                        'code' => 'teaching',
                        'name' => 'Mengajar',
                        'publication_status' => 'published',
                    ],
                ],
            ],
            [
                'code' => 'finance',
                'name' => 'Keuangan',
                'description' => 'Bidang keuangan dan perbankan',
                'publication_status' => 'archived',
                'subcategories' => [
                    [
                        'code' => 'accounting',
                        'name' => 'Akuntansi',
                        'publication_status' => 'archived',
                    ],
                ],
            ],
        ];

        foreach ($categories as $catData) {
            $subcats = $catData['subcategories'] ?? [];
            unset($catData['subcategories']);

            $category = OccupationCategory::firstOrCreate(
                ['code' => $catData['code']],
                $catData
            );

            foreach ($subcats as $subcatData) {
                OccupationSubcategory::firstOrCreate(
                    ['code' => $subcatData['code']],
                    array_merge($subcatData, ['category_id' => $category->id])
                );
            }
        }
    }
}
