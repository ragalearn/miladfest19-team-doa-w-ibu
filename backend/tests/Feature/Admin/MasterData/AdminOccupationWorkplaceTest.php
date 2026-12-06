<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\Industry;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\OccupationWorkplace;
use App\Models\User;
use App\Models\WorkplaceType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminOccupationWorkplaceTest extends TestCase
{
    use RefreshDatabase;

    private Industry $industry;

    protected function setUp(): void
    {
        parent::setUp();

        $this->industry = Industry::create([
            'code' => 'TECH',
            'name' => 'Teknologi Informasi',
            'publication_status' => 'published',
        ]);
    }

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

    private function createOccupationAndWorkplaceType(): array
    {
        $category = OccupationCategory::create([
            'code' => 'technology',
            'name' => 'Teknologi',
            'publication_status' => 'published',
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'se',
            'name' => 'Software Engineering',
            'publication_status' => 'published',
        ]);

        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend',
            'publication_status' => 'published',
        ]);

        $occupation = Occupation::create([
            'group_id' => $group->id,
            'code' => 'be-dev',
            'slug' => 'be-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'published',
        ]);

        $workplaceType = WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'published',
        ]);

        return [
            'occupation' => $occupation,
            'workplace_type' => $workplaceType,
        ];
    }

    public function test_guest_cannot_access_occupation_workplaces_index(): void
    {
        $this->getJson('/api/admin/master-data/occupation-workplaces')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_occupation_workplaces_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/occupation-workplaces')
            ->assertForbidden();
    }

    public function test_admin_can_access_occupation_workplaces_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/occupation-workplaces')
            ->assertOk();
    }

    public function test_admin_can_create_occupation_workplace(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndWorkplaceType();

        $this->postJson('/api/admin/master-data/occupation-workplaces', [
            'occupation_id' => $data['occupation']->id,
            'workplace_type_id' => $data['workplace_type']->id,
            'relevance_reason' => 'Cocok untuk pekerjaan jarak jauh',
            'activity_example' => 'Koding dari rumah',
        ])->assertCreated()
         ->assertJsonPath('data.relevance_reason', 'Cocok untuk pekerjaan jarak jauh');
    }

    public function test_admin_cannot_create_duplicate_occupation_workplace(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndWorkplaceType();

        OccupationWorkplace::create([
            'occupation_id' => $data['occupation']->id,
            'workplace_type_id' => $data['workplace_type']->id,
        ]);

        $this->postJson('/api/admin/master-data/occupation-workplaces', [
            'occupation_id' => $data['occupation']->id,
            'workplace_type_id' => $data['workplace_type']->id,
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['occupation_id']]);
    }

    public function test_admin_cannot_create_occupation_workplace_with_invalid_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $workplaceType = WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/master-data/occupation-workplaces', [
            'occupation_id' => 99999,
            'workplace_type_id' => $workplaceType->id,
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['occupation_id']]);
    }

    public function test_admin_cannot_create_occupation_workplace_with_invalid_workplace_type(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'technology',
            'name' => 'Teknologi',
            'publication_status' => 'published',
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'se',
            'name' => 'Software Engineering',
            'publication_status' => 'published',
        ]);

        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend',
            'publication_status' => 'published',
        ]);

        $occupation = Occupation::create([
            'group_id' => $group->id,
            'code' => 'be-dev',
            'slug' => 'be-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/master-data/occupation-workplaces', [
            'occupation_id' => $occupation->id,
            'workplace_type_id' => 99999,
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['workplace_type_id']]);
    }

    public function test_admin_can_show_occupation_workplace(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndWorkplaceType();

        $workplace = OccupationWorkplace::create([
            'occupation_id' => $data['occupation']->id,
            'workplace_type_id' => $data['workplace_type']->id,
        ]);

        $this->getJson('/api/admin/master-data/occupation-workplaces/' . $workplace->id)
            ->assertOk()
            ->assertJsonPath('data.occupation_id', $data['occupation']->id);
    }

    public function test_admin_cannot_show_nonexistent_occupation_workplace(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/occupation-workplaces/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_occupation_workplace(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndWorkplaceType();

        $workplace = OccupationWorkplace::create([
            'occupation_id' => $data['occupation']->id,
            'workplace_type_id' => $data['workplace_type']->id,
        ]);

        $this->putJson('/api/admin/master-data/occupation-workplaces/' . $workplace->id, [
            'relevance_reason' => 'Sangat cocok untuk remote',
            'activity_example' => 'Meeting virtual dan coding',
        ])->assertOk()
         ->assertJsonPath('data.relevance_reason', 'Sangat cocok untuk remote')
         ->assertJsonPath('data.activity_example', 'Meeting virtual dan coding');
    }

    public function test_admin_can_delete_occupation_workplace(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndWorkplaceType();

        $workplace = OccupationWorkplace::create([
            'occupation_id' => $data['occupation']->id,
            'workplace_type_id' => $data['workplace_type']->id,
        ]);

        $this->deleteJson('/api/admin/master-data/occupation-workplaces/' . $workplace->id)
            ->assertOk();
    }

    public function test_admin_cannot_delete_nonexistent_occupation_workplace(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->deleteJson('/api/admin/master-data/occupation-workplaces/99999')
            ->assertNotFound();
    }

    public function test_admin_can_filter_occupation_workplaces_by_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndWorkplaceType();

        $category2 = OccupationCategory::create([
            'code' => 'health',
            'name' => 'Kesehatan',
            'publication_status' => 'published',
        ]);

        $subcategory2 = OccupationSubcategory::create([
            'category_id' => $category2->id,
            'code' => 'med',
            'name' => 'Medicine',
            'publication_status' => 'published',
        ]);

        $group2 = OccupationGroup::create([
            'subcategory_id' => $subcategory2->id,
            'code' => 'medicine',
            'name' => 'Medicine',
            'publication_status' => 'published',
        ]);

        $occupation2 = Occupation::create([
            'group_id' => $group2->id,
            'code' => 'doctor',
            'slug' => 'doctor',
            'name' => 'Doctor',
            'publication_status' => 'published',
        ]);

        $workplaceType2 = WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'ONSITE',
            'name' => 'On-site',
            'publication_status' => 'published',
        ]);

        OccupationWorkplace::create([
            'occupation_id' => $data['occupation']->id,
            'workplace_type_id' => $data['workplace_type']->id,
        ]);

        OccupationWorkplace::create([
            'occupation_id' => $occupation2->id,
            'workplace_type_id' => $workplaceType2->id,
        ]);

        $this->getJson('/api/admin/master-data/occupation-workplaces?occupation_id=' . $data['occupation']->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.occupation_id', $data['occupation']->id);
    }

    public function test_admin_can_paginate_occupation_workplaces(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndWorkplaceType();

        for ($i = 0; $i < 25; $i++) {
            $wt = WorkplaceType::create([
                'industry_id' => $this->industry->id,
                'code' => 'wt-' . $i,
                'name' => 'Tipe ' . $i,
                'publication_status' => 'published',
            ]);

            OccupationWorkplace::create([
                'occupation_id' => $data['occupation']->id,
                'workplace_type_id' => $wt->id,
            ]);
        }

        $this->getJson('/api/admin/master-data/occupation-workplaces?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonCount(10, 'data');
    }
}
