<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\OccupationCategory;
use App\Models\OccupationSubcategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminSubcategoryTest extends TestCase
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

    private function createCategory(array $attributes = []): OccupationCategory
    {
        static $categoryCounter = 0;
        $categoryCounter++;

        return OccupationCategory::create(array_merge([
            'code' => 'technology-' . $categoryCounter,
            'name' => 'Teknologi',
            'publication_status' => 'published',
        ], $attributes));
    }

    public function test_guest_cannot_access_subcategories_index(): void
    {
        $this->getJson('/api/admin/master-data/subcategories')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_subcategories_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/subcategories')
            ->assertForbidden();
    }

    public function test_admin_can_access_subcategories_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/subcategories')
            ->assertOk();
    }

    public function test_admin_can_create_subcategory(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = $this->createCategory();

        $this->postJson('/api/admin/master-data/subcategories', [
            'category_id' => $category->id,
            'code' => 'software-engineering',
            'name' => 'Rekayasa Perangkat Lunak',
        ])->assertCreated()
         ->assertJsonPath('data.code', 'software-engineering');
    }

    public function test_admin_cannot_create_subcategory_with_invalid_parent(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/subcategories', [
            'category_id' => 99999,
            'code' => 'software-engineering',
            'name' => 'Rekayasa Perangkat Lunak',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['category_id']]);
    }

    public function test_admin_cannot_create_duplicate_subcategory_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = $this->createCategory();

        OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'software-engineering',
            'name' => 'Rekayasa Perangkat Lunak',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/subcategories', [
            'category_id' => $category->id,
            'code' => 'software-engineering',
            'name' => 'RPL Dup',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_can_show_subcategory(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = $this->createCategory();
        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'software-engineering',
            'name' => 'Rekayasa Perangkat Lunak',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/subcategories/' . $subcategory->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'software-engineering');
    }

    public function test_admin_cannot_show_nonexistent_subcategory(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/subcategories/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_subcategory(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = $this->createCategory();
        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'software-engineering',
            'name' => 'Rekayasa Perangkat Lunak',
            'publication_status' => 'draft',
        ]);

        $this->putJson('/api/admin/master-data/subcategories/' . $subcategory->id, [
            'name' => 'Rekayasa Perangkat Lunak Modern',
        ])->assertOk()
         ->assertJsonPath('data.name', 'Rekayasa Perangkat Lunak Modern');
    }

    public function test_admin_can_filter_subcategories_by_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category1 = $this->createCategory(['code' => 'tech', 'name' => 'Teknologi']);
        $category2 = $this->createCategory(['code' => 'health', 'name' => 'Kesehatan', 'publication_status' => 'published']);

        OccupationSubcategory::create([
            'category_id' => $category1->id,
            'code' => 'se',
            'name' => 'Software Engineering',
            'publication_status' => 'draft',
        ]);

        OccupationSubcategory::create([
            'category_id' => $category2->id,
            'code' => 'med',
            'name' => 'Medicine',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/subcategories?category_id=' . $category1->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'se');
    }

    public function test_subcategory_cannot_be_published_if_category_not_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = $this->createCategory(['publication_status' => 'draft']);

        $this->postJson('/api/admin/master-data/subcategories', [
            'category_id' => $category->id,
            'code' => 'se',
            'name' => 'Software Engineering',
            'publication_status' => 'published',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['category_id']]);
    }

    public function test_subcategory_can_be_published_if_category_is_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = $this->createCategory(['publication_status' => 'published']);

        $this->postJson('/api/admin/master-data/subcategories', [
            'category_id' => $category->id,
            'code' => 'se',
            'name' => 'Software Engineering',
            'publication_status' => 'published',
        ])->assertCreated();
    }
}
