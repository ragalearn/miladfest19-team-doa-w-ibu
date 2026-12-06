<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\Industry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminIndustryTest extends TestCase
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

    public function test_guest_cannot_access_industries_index(): void
    {
        $this->getJson('/api/admin/master-data/industries')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_industries_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/industries')
            ->assertForbidden();
    }

    public function test_admin_can_access_industries_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/industries')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_admin_can_create_industry(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/industries', [
            'code' => 'TECH',
            'name' => 'Teknologi Informasi',
            'description' => 'Bidang teknologi informasi dan komunikasi',
        ])->assertCreated()
         ->assertJsonStructure([
            'data',
            'message',
            'request_id',
        ]);
    }

    public function test_admin_cannot_create_duplicate_industry_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        Industry::create([
            'code' => 'TECH',
            'name' => 'Teknologi Informasi',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/industries', [
            'code' => 'TECH',
            'name' => 'Teknologi Informasi Dup',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_can_show_industry(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $industry = Industry::create([
            'code' => 'TECH',
            'name' => 'Teknologi Informasi',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/industries/' . $industry->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'TECH');
    }

    public function test_admin_cannot_show_nonexistent_industry(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/industries/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_industry(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $industry = Industry::create([
            'code' => 'TECH',
            'name' => 'Teknologi Informasi',
            'publication_status' => 'draft',
        ]);

        $this->putJson('/api/admin/master-data/industries/' . $industry->id, [
            'name' => 'Teknologi Informasi dan Komunikasi',
        ])->assertOk()
         ->assertJsonPath('data.name', 'Teknologi Informasi dan Komunikasi');
    }

    public function test_admin_cannot_update_nonexistent_industry(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->putJson('/api/admin/master-data/industries/99999', [
            'name' => 'Updated',
        ])->assertNotFound();
    }

    public function test_admin_can_search_industries(): void
    {
        Sanctum::actingAs($this->createAdmin());

        Industry::create([
            'code' => 'TECH',
            'name' => 'Teknologi Informasi',
            'publication_status' => 'draft',
        ]);

        Industry::create([
            'code' => 'HEALTH',
            'name' => 'Kesehatan',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/industries?search=Teknologi')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_filter_industries_by_publication_status(): void
    {
        Sanctum::actingAs($this->createAdmin());

        Industry::create([
            'code' => 'TECH',
            'name' => 'Teknologi Informasi',
            'publication_status' => 'published',
        ]);

        Industry::create([
            'code' => 'HEALTH',
            'name' => 'Kesehatan',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/industries?publication_status=published')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'TECH');
    }

    public function test_admin_can_paginate_industries(): void
    {
        Sanctum::actingAs($this->createAdmin());

        for ($i = 0; $i < 25; $i++) {
            Industry::create([
                'code' => 'ind-' . $i,
                'name' => 'Industri ' . $i,
                'publication_status' => 'draft',
            ]);
        }

        $this->getJson('/api/admin/master-data/industries?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonCount(10, 'data');
    }

    public function test_invalid_per_page_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/industries?per_page=0')
            ->assertUnprocessable();
    }

    public function test_invalid_page_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/industries?page=0')
            ->assertUnprocessable();
    }
}
