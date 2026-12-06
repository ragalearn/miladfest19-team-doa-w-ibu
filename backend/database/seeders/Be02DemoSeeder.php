<?php

namespace Database\Seeders;

use App\Models\CareerRoadmap;
use App\Models\LearningResource;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSkill;
use App\Models\OccupationSubcategory;
use App\Models\RoadmapStage;
use App\Models\Skill;
use App\Models\SkillDevelopmentGuide;
use App\Models\User;
use App\Models\UserSkill;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * BE02-04/05 | Seeder DEMO untuk BE-02. Idempotent (aman dijalankan berulang).
 *
 * Jalankan:  php artisan db:seed --class=Be02DemoSeeder
 *
 * - Hanya berjalan di environment local/testing (tidak pernah di production).
 * - Semua data diberi awalan "[DEMO]" / kode "demo-..." dan BUKAN data resmi:
 *   isi guide/roadmap adalah contoh agar frontend & test bisa jalan. Data resmi
 *   harus berasal dari sumber yang layak lewat import BE-01.
 * - Menyisipkan skill/profesi demo bila belum ada; jika BE-01 punya seeder sendiri, hapus bagian itu.
 */
class Be02DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            $this->command?->warn('Be02DemoSeeder dilewati: hanya untuk environment local/testing.');

            return;
        }

        DB::transaction(function () {
            // --- master minimal (stub/BE-01) ---
            $skills = [];
            foreach ([
                'demo-php' => '[DEMO] PHP',
                'demo-sql' => '[DEMO] SQL',
                'demo-api' => '[DEMO] Desain REST API',
                'demo-git' => '[DEMO] Git',
                'demo-test' => '[DEMO] Pengujian Otomatis',
            ] as $code => $name) {
                $skills[$code] = Skill::updateOrCreate(['code' => $code], ['name' => $name]);
            }

            $demoCategory = OccupationCategory::updateOrCreate(
                ['code' => 'demo-category'],
                ['name' => '[DEMO] Category', 'publication_status' => 'published']
            );
            $demoSubcategory = OccupationSubcategory::updateOrCreate(
                ['code' => 'demo-subcategory'],
                ['category_id' => $demoCategory->id, 'name' => '[DEMO] Subcategory', 'publication_status' => 'published']
            );
            $demoGroup = OccupationGroup::updateOrCreate(
                ['code' => 'demo-group'],
                ['subcategory_id' => $demoSubcategory->id, 'name' => '[DEMO] Group', 'publication_status' => 'published']
            );

            $occ = Occupation::updateOrCreate(['slug' => 'demo-backend-developer'], [
                'group_id' => $demoGroup->id,
                'code' => 'demo-backend-developer',
                'name' => '[DEMO] Backend Developer',
                'summary' => 'Profesi contoh untuk pengujian BE-02.',
                'publication_status' => config('careerpath.published_status'),
            ]);

            foreach ([
                ['demo-php', 'required', 4], ['demo-sql', 'required', 3], ['demo-api', 'required', 3],
                ['demo-git', 'recommended', 2], ['demo-test', 'recommended', 3],
            ] as [$code, $type, $target]) {
                OccupationSkill::updateOrCreate(
                    ['occupation_id' => $occ->id, 'skill_id' => $skills[$code]->id],
                    ['requirement_type' => $type, 'target_level' => $target]
                );
            }

            // --- sumber belajar & guide (milik BE-02) ---
            $pub = config('careerpath.published_status');
            $resources = [
                'demo-php' => ['[DEMO] Dokumentasi Laravel', 'documentation', 'Laravel', 'https://laravel.com/docs'],
                'demo-sql' => ['[DEMO] Dokumentasi MySQL', 'documentation', 'MySQL', 'https://dev.mysql.com/doc/'],
                'demo-api' => ['[DEMO] Panduan HTTP (MDN)', 'documentation', 'MDN', 'https://developer.mozilla.org/en-US/docs/Web/HTTP'],
                'demo-git' => ['[DEMO] Dokumentasi Git', 'documentation', 'Git', 'https://git-scm.com/doc'],
            ];
            $res = [];
            foreach ($resources as $code => [$name, $type, $provider, $url]) {
                $res[$code] = LearningResource::firstOrCreate(
                    ['skill_id' => $skills[$code]->id, 'name' => $name],
                    ['type' => $type, 'provider' => $provider, 'url' => $url, 'publication_status' => $pub]
                );
            }

            foreach ([
                'demo-php' => [4, 'Menulis controller dan service Laravel yang rapi.', 'Bangun CRUD kecil dengan validasi.', 'Buat endpoint profil dengan test.'],
                'demo-sql' => [3, 'Merancang tabel, relasi, dan query dasar.', 'Latihan JOIN dan indeks.', 'Rancang ERD untuk aplikasi kecil.'],
                'demo-api' => [3, 'Mendesain endpoint REST dengan status code yang tepat.', 'Tulis kontrak endpoint dan contoh response.', 'Dokumentasikan satu modul di Postman.'],
            ] as $code => [$lvl, $objective, $activity, $practice]) {
                SkillDevelopmentGuide::firstOrCreate(
                    ['skill_id' => $skills[$code]->id, 'sequence_order' => 1],
                    ['target_level' => $lvl, 'objective' => $objective, 'suggested_activity' => $activity,
                        'practice_task' => $practice, 'publication_status' => $pub]
                );
            }

            // --- template roadmap (milik BE-02) ---
            $roadmap = CareerRoadmap::updateOrCreate(
                ['occupation_id' => $occ->id, 'title' => '[DEMO] Roadmap Backend Developer'],
                ['description' => 'Contoh urutan belajar untuk pengujian; bukan rekomendasi resmi.', 'publication_status' => $pub]
            );
            foreach ([
                1 => ['Dasar pemrograman dan Git', 'Menguasai dasar PHP dan alur kerja Git.', ['demo-php', 'demo-git']],
                2 => ['Database dan API', 'Mampu merancang tabel dan membuat REST API.', ['demo-sql', 'demo-api']],
                3 => ['Kualitas dan pengujian', 'Menulis test otomatis untuk fitur utama.', ['demo-test']],
            ] as $order => [$title, $objective, $codes]) {
                $stage = RoadmapStage::updateOrCreate(
                    ['roadmap_id' => $roadmap->id, 'sequence_order' => $order],
                    ['title' => $title, 'objective' => $objective]
                );
                $stage->skills()->syncWithoutDetaching(collect($codes)->map(fn ($c) => $skills[$c]->id)->all());
                $stage->resources()->syncWithoutDetaching(
                    collect($codes)->filter(fn ($c) => isset($res[$c]))->map(fn ($c) => $res[$c]->id)->values()->all()
                );
            }

            // --- user demo (hanya dev lokal) ---
            $user = User::firstOrCreate(
                ['email' => 'demo.be02@careerpath.test'],
                ['name' => 'Demo BE02', 'password' => Hash::make('password')]
            );
            foreach (['demo-php' => 4, 'demo-sql' => 3, 'demo-git' => 2, 'demo-api' => null] as $code => $level) {
                UserSkill::updateOrCreate(
                    ['user_id' => $user->id, 'skill_id' => $skills[$code]->id],
                    ['current_level' => $level] // demo-api sengaja NULL = unknown
                );
            }
        });

        $this->command?->info('Be02DemoSeeder selesai. User demo: demo.be02@careerpath.test / password (hanya lokal).');
    }
}
