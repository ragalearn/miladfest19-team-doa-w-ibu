<?php

namespace Tests\Feature\Admin\Governance;

use App\Models\DataSource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminDataSourceTest extends TestCase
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

    public function test_guest_cannot_access_data_sources_index(): void
    {
        $this->getJson('/api/admin/data-sources')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_data_sources_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/data-sources')
            ->assertForbidden();
    }

    public function test_admin_can_access_data_sources_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/data-sources')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_admin_can_create_data_source(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/data-sources', [
            'code' => 'bls-onet',
            'name' => 'Bureau of Labor Statistics O*NET',
            'type' => 'government',
            'url' => 'https://www.onetcenter.org',
            'description' => 'Sumber data profesi dari AS',
            'verification_status' => 'pending',
        ])->assertCreated()
         ->assertJsonPath('data.code', 'bls-onet')
         ->assertJsonPath('data.name', 'Bureau of Labor Statistics O*NET')
         ->assertJsonPath('data.type', 'government')
         ->assertJsonPath('data.verification_status', 'pending');
    }

    public function test_admin_cannot_create_duplicate_data_source_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        DataSource::create([
            'code' => 'bls-onet',
            'name' => 'Bureau of Labor Statistics O*NET',
            'type' => 'government',
            'verification_status' => 'pending',
        ]);

        $this->postJson('/api/admin/data-sources', [
            'code' => 'bls-onet',
            'name' => 'Duplicate',
            'type' => 'government',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_can_show_data_source(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $dataSource = DataSource::create([
            'code' => 'indeed-jobs',
            'name' => 'Indeed Jobs',
            'type' => 'job_board',
            'url' => 'https://indeed.com',
            'verification_status' => 'pending',
        ]);

        $this->getJson('/api/admin/data-sources/' . $dataSource->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'indeed-jobs');
    }

    public function test_admin_cannot_show_nonexistent_data_source(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/data-sources/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_data_source(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $dataSource = DataSource::create([
            'code' => 'glassdoor',
            'name' => 'Glassdoor',
            'type' => 'company',
            'verification_status' => 'pending',
        ]);

        $this->putJson('/api/admin/data-sources/' . $dataSource->id, [
            'name' => 'Glassdoor Updated',
            'type' => 'company',
        ])->assertOk()
         ->assertJsonPath('data.name', 'Glassdoor Updated');
    }

    public function test_admin_cannot_update_nonexistent_data_source(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->putJson('/api/admin/data-sources/99999', [
            'type' => 'government',
            'name' => 'Updated',
        ])->assertNotFound();
    }

    public function test_admin_can_verify_data_source(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $dataSource = DataSource::create([
            'code' => 'survey-2024',
            'name' => 'Career Survey 2024',
            'type' => 'survey',
            'verification_status' => 'pending',
        ]);

        $this->postJson('/api/admin/data-sources/' . $dataSource->id . '/verify')
            ->assertOk()
            ->assertJsonPath('data.verification_status', 'verified')
            ->assertJsonStructure(['data' => ['verified_by']]);
    }

    public function test_admin_cannot_verify_nonexistent_data_source(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/data-sources/99999/verify')
            ->assertNotFound();
    }

    public function test_admin_can_reject_data_source(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $dataSource = DataSource::create([
            'code' => 'rejected-src',
            'name' => 'Rejected Source',
            'type' => 'other',
            'verification_status' => 'pending',
        ]);

        $this->postJson('/api/admin/data-sources/' . $dataSource->id . '/reject', [
            'reason' => 'Sumber tidak valid.',
        ])->assertOk()
         ->assertJsonPath('data.verification_status', 'rejected');
    }

    public function test_admin_cannot_reject_data_source_without_reason(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $dataSource = DataSource::create([
            'code' => 'rejected-src-2',
            'name' => 'Rejected Source 2',
            'type' => 'other',
            'verification_status' => 'pending',
        ]);

        $this->postJson('/api/admin/data-sources/' . $dataSource->id . '/reject', [])
            ->assertUnprocessable()
            ->assertJsonStructure(['errors' => ['reason']]);
    }

    public function test_admin_can_search_data_sources(): void
    {
        Sanctum::actingAs($this->createAdmin());

        DataSource::create([
            'code' => 'bls-onet',
            'name' => 'Bureau of Labor Statistics',
            'type' => 'government',
            'verification_status' => 'pending',
        ]);

        DataSource::create([
            'code' => 'indeed',
            'name' => 'Indeed',
            'type' => 'job_board',
            'verification_status' => 'pending',
        ]);

        $this->getJson('/api/admin/data-sources?search=Bureau')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_filter_data_sources_by_verification_status(): void
    {
        Sanctum::actingAs($this->createAdmin());

        DataSource::create([
            'code' => 'src-1',
            'name' => 'Source 1',
            'type' => 'government',
            'verification_status' => 'verified',
        ]);

        DataSource::create([
            'code' => 'src-2',
            'name' => 'Source 2',
            'type' => 'government',
            'verification_status' => 'pending',
        ]);

        $this->getJson('/api/admin/data-sources?verification_status=verified')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'src-1');
    }

    public function test_admin_can_paginate_data_sources(): void
    {
        Sanctum::actingAs($this->createAdmin());

        for ($i = 0; $i < 25; $i++) {
            DataSource::create([
                'code' => 'src-' . $i,
                'name' => 'Source ' . $i,
                'type' => 'government',
                'verification_status' => 'pending',
            ]);
        }

        $this->getJson('/api/admin/data-sources?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonCount(10, 'data');
    }
}
