<?php

namespace Tests\Feature\Admin;

use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\Skill;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(): User
    {
        $admin = User::factory()->create();
        $admin->forceFill(['role' => 'admin'])->save();

        return $admin;
    }

    private function createUser(): User
    {
        return User::factory()->create();
    }

    public function test_guest_cannot_access_dashboard(): void
    {
        $this->getJson('/api/admin/dashboard')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_dashboard(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/dashboard')
            ->assertForbidden();
    }

    public function test_admin_can_access_dashboard(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'counts' => [
                        'published_occupations',
                        'pending_reviews',
                        'draft_items',
                        'active_skills',
                    ],
                    'pending_reviews',
                ],
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_dashboard_statistics_match_database(): void
    {
        Sanctum::actingAs($this->createAdmin());

        // Create published category, subcategory, group, and occupations
        $category = OccupationCategory::create([
            'code' => 'CAT-01',
            'name' => 'Teknologi',
            'description' => 'Bidang teknologi',
            'publication_status' => 'published',
        ]);
        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'SUBCAT-01',
            'name' => 'Pengembangan Perangkat Lunak',
            'publication_status' => 'published',
        ]);
        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'GROUP-01',
            'name' => 'Back-end Developer',
            'description' => 'Membangun sistem back-end',
            'publication_status' => 'published',
        ]);
        Occupation::create([
            'group_id' => $group->id,
            'code' => 'OCC-01',
            'slug' => 'back-end-developer',
            'name' => 'Back-end Developer',
            'summary' => 'Membangun sistem back-end',
            'publication_status' => 'published',
        ]);
        Occupation::create([
            'group_id' => $group->id,
            'code' => 'OCC-02',
            'slug' => 'front-end-developer',
            'name' => 'Front-end Developer',
            'summary' => 'Membangun antarmuka pengguna',
            'publication_status' => 'published',
        ]);

        // Create draft occupation
        Occupation::create([
            'group_id' => $group->id,
            'code' => 'OCC-03',
            'slug' => 'devops-engineer',
            'name' => 'DevOps Engineer',
            'summary' => 'Mengelola infrastruktur',
            'publication_status' => 'draft',
        ]);

        // Create skills
        Skill::create(['code' => 'SKILL-01', 'name' => 'PHP', 'description' => 'Bahasa pemrograman PHP']);
        Skill::create(['code' => 'SKILL-02', 'name' => 'Laravel', 'description' => 'Framework PHP']);

        // Create review subcategory
        OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'SUBCAT-02',
            'name' => 'Data Science',
            'publication_status' => 'review',
        ]);

        $response = $this->getJson('/api/admin/dashboard');
        $response->assertOk();

        $data = $response->json('data');

        $this->assertSame(2, $data['counts']['published_occupations']);
        $this->assertSame(1, $data['counts']['draft_items']);
        $this->assertSame(2, $data['counts']['active_skills']);
        $this->assertSame(2, $data['counts']['pending_reviews']);
    }

    public function test_dashboard_empty_database_returns_zero(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $response = $this->getJson('/api/admin/dashboard');
        $response->assertOk();

        $data = $response->json('data');

        $this->assertSame(0, $data['counts']['published_occupations']);
        $this->assertSame(0, $data['counts']['pending_reviews']);
        $this->assertSame(0, $data['counts']['draft_items']);
        $this->assertSame(0, $data['counts']['active_skills']);
        $this->assertSame([], $data['pending_reviews']);
    }

    public function test_dashboard_response_envelope(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $response = $this->getJson('/api/admin/dashboard');
        $response->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_dashboard_no_dummy_data(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $response = $this->getJson('/api/admin/dashboard');
        $response->assertOk();

        $data = $response->json('data');

        // All counts should be integers (not strings)
        $this->assertIsInt($data['counts']['published_occupations']);
        $this->assertIsInt($data['counts']['pending_reviews']);
        $this->assertIsInt($data['counts']['draft_items']);
        $this->assertIsInt($data['counts']['active_skills']);

        // pending_reviews should be an array
        $this->assertIsArray($data['pending_reviews']);
    }
}
