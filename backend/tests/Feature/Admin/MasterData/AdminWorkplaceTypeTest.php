<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\Industry;
use App\Models\User;
use App\Models\WorkplaceType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminWorkplaceTypeTest extends TestCase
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

    public function test_guest_cannot_access_workplace_types_index(): void
    {
        $this->getJson('/api/admin/master-data/workplace-types')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_workplace_types_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/workplace-types')
            ->assertForbidden();
    }

    public function test_admin_can_access_workplace_types_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/workplace-types')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_admin_can_create_workplace_type(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/workplace-types', [
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'description' => 'Kerja dari jarak jauh',
        ])->assertCreated()
         ->assertJsonStructure([
            'data',
            'message',
            'request_id',
        ]);
    }

    public function test_admin_cannot_create_workplace_type_without_industry(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/workplace-types', [
            'code' => 'REMOTE',
            'name' => 'Remote',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['industry_id']]);
    }

    public function test_admin_cannot_create_workplace_type_with_invalid_industry(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/workplace-types', [
            'industry_id' => 99999,
            'code' => 'REMOTE',
            'name' => 'Remote',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['industry_id']]);
    }

    public function test_admin_cannot_create_duplicate_workplace_type_name(): void
    {
        Sanctum::actingAs($this->createAdmin());

        WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/workplace-types', [
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE-2',
            'name' => 'Remote',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['name']]);
    }

    public function test_admin_can_show_workplace_type_with_industry_relation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $workplaceType = WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/workplace-types/' . $workplaceType->id)
            ->assertOk()
            ->assertJsonPath('data.industry_id', $this->industry->id)
            ->assertJsonPath('data.industry.name', 'Teknologi Informasi');
    }

    public function test_admin_can_filter_workplace_types_by_industry(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $otherIndustry = Industry::create([
            'code' => 'HEALTH',
            'name' => 'Kesehatan',
            'publication_status' => 'draft',
        ]);

        WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'draft',
        ]);

        WorkplaceType::create([
            'industry_id' => $otherIndustry->id,
            'code' => 'KLINIK',
            'name' => 'Klinik',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/workplace-types?industry_id=' . $otherIndustry->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'KLINIK');
    }

    public function test_admin_can_create_workplace_type_as_draft_only(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/workplace-types', [
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
        ])->assertCreated()
         ->assertJsonPath('data.publication_status', 'draft');
    }

    public function test_admin_cannot_bypass_review_with_publication_status(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/workplace-types', [
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'published',
        ])->assertUnprocessable();
    }

    public function test_admin_cannot_create_duplicate_workplace_type_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/workplace-types', [
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote Dup',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_can_show_workplace_type(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $workplaceType = WorkplaceType::create([
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/workplace-types/' . $workplaceType->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'REMOTE');
    }

    public function test_admin_cannot_show_nonexistent_workplace_type(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/workplace-types/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_workplace_type(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $workplaceType = WorkplaceType::create([
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'draft',
        ]);

        $this->putJson('/api/admin/master-data/workplace-types/' . $workplaceType->id, [
            'name' => 'Remote Work',
        ])->assertOk()
         ->assertJsonPath('data.name', 'Remote Work');
    }

    public function test_admin_cannot_update_nonexistent_workplace_type(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->putJson('/api/admin/master-data/workplace-types/99999', [
            'name' => 'Updated',
        ])->assertNotFound();
    }

    public function test_admin_can_search_workplace_types(): void
    {
        Sanctum::actingAs($this->createAdmin());

        WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'draft',
        ]);

        WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'ONSITE',
            'name' => 'On-site',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/workplace-types?search=Remote')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_filter_workplace_types_by_publication_status(): void
    {
        Sanctum::actingAs($this->createAdmin());

        WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'REMOTE',
            'name' => 'Remote',
            'publication_status' => 'published',
        ]);

        WorkplaceType::create([
            'industry_id' => $this->industry->id,
            'code' => 'ONSITE',
            'name' => 'On-site',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/workplace-types?publication_status=published')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'REMOTE');
    }

    public function test_admin_can_paginate_workplace_types(): void
    {
        Sanctum::actingAs($this->createAdmin());

        for ($i = 0; $i < 25; $i++) {
            WorkplaceType::create([
                'industry_id' => $this->industry->id,
                'code' => 'wt-' . $i,
                'name' => 'Tipe Tempat Kerja ' . $i,
                'publication_status' => 'draft',
            ]);
        }

        $this->getJson('/api/admin/master-data/workplace-types?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonCount(10, 'data');
    }

    public function test_invalid_per_page_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/workplace-types?per_page=0')
            ->assertUnprocessable();
    }

    public function test_invalid_page_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/workplace-types?page=0')
            ->assertUnprocessable();
    }
}
