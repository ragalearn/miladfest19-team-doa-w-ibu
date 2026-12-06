<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminOccupationTest extends TestCase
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

    private function createGroup(array $attributes = []): OccupationGroup
    {
        static $groupCounter = 0;
        $groupCounter++;

        $category = OccupationCategory::create([
            'code' => 'technology-' . $groupCounter,
            'name' => 'Teknologi',
            'publication_status' => 'published',
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'software-engineering-' . $groupCounter,
            'name' => 'Rekayasa Perangkat Lunak',
            'publication_status' => 'published',
        ]);

        return OccupationGroup::create(array_merge([
            'subcategory_id' => $subcategory->id,
            'code' => 'backend-' . $groupCounter,
            'name' => 'Backend Development',
            'publication_status' => 'published',
        ], $attributes));
    }

    public function test_guest_cannot_access_occupations_index(): void
    {
        $this->getJson('/api/admin/master-data/occupations')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_occupations_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/occupations')
            ->assertForbidden();
    }

    public function test_admin_can_access_occupations_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/occupations')
            ->assertOk();
    }

    public function test_admin_can_create_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $group = $this->createGroup();

        $this->postJson('/api/admin/master-data/occupations', [
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
            'summary' => 'Membangun sistem backend',
        ])->assertCreated()
         ->assertJsonPath('data.code', 'backend-dev');
    }

    public function test_admin_cannot_create_occupation_with_invalid_parent(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/occupations', [
            'group_id' => 99999,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['group_id']]);
    }

    public function test_admin_cannot_create_duplicate_occupation_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $group = $this->createGroup();

        Occupation::create([
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/occupations', [
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-dev-2',
            'name' => 'Backend Developer 2',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_cannot_create_duplicate_occupation_slug(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $group = $this->createGroup();

        Occupation::create([
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/occupations', [
            'group_id' => $group->id,
            'code' => 'frontend-dev',
            'slug' => 'backend-developer',
            'name' => 'Frontend Developer',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['slug']]);
    }

    public function test_admin_can_show_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $group = $this->createGroup();
        $occupation = Occupation::create([
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/occupations/' . $occupation->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'backend-dev');
    }

    public function test_admin_cannot_show_nonexistent_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/occupations/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $group = $this->createGroup();
        $occupation = Occupation::create([
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'draft',
        ]);

        $this->putJson('/api/admin/master-data/occupations/' . $occupation->id, [
            'name' => 'Senior Backend Developer',
        ])->assertOk()
         ->assertJsonPath('data.name', 'Senior Backend Developer');
    }

    public function test_admin_can_filter_occupations_by_group(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $group1 = $this->createGroup(['code' => 'backend', 'name' => 'Backend']);
        $group2 = $this->createGroup(['code' => 'frontend', 'name' => 'Frontend']);

        Occupation::create([
            'group_id' => $group1->id,
            'code' => 'be-dev',
            'slug' => 'be-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'draft',
        ]);

        Occupation::create([
            'group_id' => $group2->id,
            'code' => 'fe-dev',
            'slug' => 'fe-developer',
            'name' => 'Frontend Developer',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/occupations?group_id=' . $group1->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'be-dev');
    }

    public function test_occupation_cannot_be_published_if_group_not_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $group = $this->createGroup(['publication_status' => 'draft']);

        $this->postJson('/api/admin/master-data/occupations', [
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'published',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['group_id']]);
    }

    public function test_occupation_can_be_published_if_group_is_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $group = $this->createGroup(['publication_status' => 'published']);

        $this->postJson('/api/admin/master-data/occupations', [
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
            'publication_status' => 'published',
        ])->assertCreated();
    }
}
