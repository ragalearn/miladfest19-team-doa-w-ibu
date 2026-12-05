<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\OccupationCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminCategoryTest extends TestCase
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

    public function test_guest_cannot_access_categories_index(): void
    {
        $this->getJson('/api/admin/master-data/categories')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_categories_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/categories')
            ->assertForbidden();
    }

    public function test_admin_can_access_categories_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/categories')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_admin_can_create_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/categories', [
            'code' => 'technology',
            'name' => 'Teknologi',
            'description' => 'Bidang teknologi dan informatika',
        ])->assertCreated()
         ->assertJsonStructure([
            'data',
            'message',
            'request_id',
        ]);
    }

    public function test_admin_cannot_create_duplicate_category_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        OccupationCategory::create([
            'code' => 'technology',
            'name' => 'Teknologi',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/categories', [
            'code' => 'technology',
            'name' => 'Teknologi Dup',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_can_show_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'health',
            'name' => 'Kesehatan',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/categories/' . $category->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'health');
    }

    public function test_admin_cannot_show_nonexistent_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/categories/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'health',
            'name' => 'Kesehatan',
            'publication_status' => 'draft',
        ]);

        $this->putJson('/api/admin/master-data/categories/' . $category->id, [
            'name' => 'Kesehatan dan Medis',
        ])->assertOk()
         ->assertJsonPath('data.name', 'Kesehatan dan Medis');
    }

    public function test_admin_cannot_update_nonexistent_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->putJson('/api/admin/master-data/categories/99999', [
            'name' => 'Updated',
        ])->assertNotFound();
    }

    public function test_admin_can_search_categories(): void
    {
        Sanctum::actingAs($this->createAdmin());

        OccupationCategory::create([
            'code' => 'technology',
            'name' => 'Teknologi',
            'publication_status' => 'draft',
        ]);

        OccupationCategory::create([
            'code' => 'health',
            'name' => 'Kesehatan',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/categories?search=Teknologi')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_filter_categories_by_publication_status(): void
    {
        Sanctum::actingAs($this->createAdmin());

        OccupationCategory::create([
            'code' => 'tech',
            'name' => 'Teknologi',
            'publication_status' => 'published',
        ]);

        OccupationCategory::create([
            'code' => 'health',
            'name' => 'Kesehatan',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/categories?publication_status=published')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'tech');
    }

    public function test_admin_can_paginate_categories(): void
    {
        Sanctum::actingAs($this->createAdmin());

        for ($i = 0; $i < 25; $i++) {
            OccupationCategory::create([
                'code' => 'cat-' . $i,
                'name' => 'Kategori ' . $i,
                'publication_status' => 'draft',
            ]);
        }

        $this->getJson('/api/admin/master-data/categories?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonCount(10, 'data');
    }

    public function test_invalid_per_page_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/categories?per_page=0')
            ->assertUnprocessable();
    }

    public function test_invalid_page_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/categories?page=0')
            ->assertUnprocessable();
    }
}
