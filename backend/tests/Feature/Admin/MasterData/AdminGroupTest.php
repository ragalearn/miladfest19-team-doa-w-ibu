<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminGroupTest extends TestCase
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

    private function createSubcategory(array $attributes = []): OccupationSubcategory
    {
        static $subcategoryCounter = 0;
        $subcategoryCounter++;

        $category = OccupationCategory::create([
            'code' => 'technology-' . $subcategoryCounter,
            'name' => 'Teknologi',
            'publication_status' => 'published',
        ]);

        return OccupationSubcategory::create(array_merge([
            'category_id' => $category->id,
            'code' => 'software-engineering-' . $subcategoryCounter,
            'name' => 'Rekayasa Perangkat Lunak',
            'publication_status' => 'published',
        ], $attributes));
    }

    public function test_guest_cannot_access_groups_index(): void
    {
        $this->getJson('/api/admin/master-data/groups')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_groups_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/groups')
            ->assertForbidden();
    }

    public function test_admin_can_access_groups_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/groups')
            ->assertOk();
    }

    public function test_admin_can_create_group(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $subcategory = $this->createSubcategory();

        $this->postJson('/api/admin/master-data/groups', [
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend Development',
            'description' => 'Pengembangan backend',
        ])->assertCreated()
         ->assertJsonPath('data.code', 'backend');
    }

    public function test_admin_cannot_create_group_with_invalid_parent(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/groups', [
            'subcategory_id' => 99999,
            'code' => 'backend',
            'name' => 'Backend Development',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['subcategory_id']]);
    }

    public function test_admin_cannot_create_duplicate_group_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $subcategory = $this->createSubcategory();

        OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend Development',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/groups', [
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend Dup',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_can_show_group(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $subcategory = $this->createSubcategory();
        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend Development',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/groups/' . $group->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'backend');
    }

    public function test_admin_cannot_show_nonexistent_group(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/groups/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_group(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $subcategory = $this->createSubcategory();
        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend Development',
            'publication_status' => 'draft',
        ]);

        $this->putJson('/api/admin/master-data/groups/' . $group->id, [
            'name' => 'Backend Development Modern',
        ])->assertOk()
         ->assertJsonPath('data.name', 'Backend Development Modern');
    }

    public function test_admin_can_filter_groups_by_subcategory(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $subcategory1 = $this->createSubcategory(['code' => 'se', 'name' => 'Software Engineering']);
        $subcategory2 = $this->createSubcategory(['code' => 'ds', 'name' => 'Data Science']);

        OccupationGroup::create([
            'subcategory_id' => $subcategory1->id,
            'code' => 'backend',
            'name' => 'Backend',
            'publication_status' => 'draft',
        ]);

        OccupationGroup::create([
            'subcategory_id' => $subcategory2->id,
            'code' => 'data-analyst',
            'name' => 'Data Analyst',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/groups?subcategory_id=' . $subcategory1->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'backend');
    }

    public function test_group_cannot_be_published_if_subcategory_not_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $subcategory = $this->createSubcategory(['publication_status' => 'draft']);

        $this->postJson('/api/admin/master-data/groups', [
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend Development',
            'publication_status' => 'published',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['subcategory_id']]);
    }

    public function test_group_can_be_published_if_subcategory_is_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $subcategory = $this->createSubcategory(['publication_status' => 'published']);

        $this->postJson('/api/admin/master-data/groups', [
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend Development',
            'publication_status' => 'published',
        ])->assertCreated();
    }
}
