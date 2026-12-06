<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\EducationProgram;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminEducationProgramTest extends TestCase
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

    public function test_guest_cannot_access_education_programs_index(): void
    {
        $this->getJson('/api/admin/master-data/education-programs')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_education_programs_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/education-programs')
            ->assertForbidden();
    }

    public function test_admin_can_access_education_programs_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/education-programs')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_admin_can_create_education_program(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/education-programs', [
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'description' => 'Program studi teknik informatika',
        ])->assertCreated()
         ->assertJsonStructure([
            'data',
            'message',
            'request_id',
        ]);
    }

    public function test_admin_cannot_create_duplicate_education_program_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        EducationProgram::create([
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/master-data/education-programs', [
            'code' => 'S1-TI',
            'level' => 'S2',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika Dup',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_can_show_education_program(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $program = EducationProgram::create([
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/education-programs/' . $program->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'S1-TI');
    }

    public function test_admin_cannot_show_nonexistent_education_program(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/education-programs/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_education_program(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $program = EducationProgram::create([
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'publication_status' => 'draft',
        ]);

        $this->putJson('/api/admin/master-data/education-programs/' . $program->id, [
            'program_name' => 'Sarjana Teknik Informatika Terapan',
        ])->assertOk()
         ->assertJsonPath('data.program_name', 'Sarjana Teknik Informatika Terapan');
    }

    public function test_admin_cannot_update_nonexistent_education_program(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->putJson('/api/admin/master-data/education-programs/99999', [
            'program_name' => 'Updated',
        ])->assertNotFound();
    }

    public function test_admin_can_search_education_programs(): void
    {
        Sanctum::actingAs($this->createAdmin());

        EducationProgram::create([
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'publication_status' => 'draft',
        ]);

        EducationProgram::create([
            'code' => 'S1-SI',
            'level' => 'S1',
            'field' => 'Sistem Informasi',
            'program_name' => 'Sarjana Sistem Informasi',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/education-programs?search=Teknik Informatika')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_filter_education_programs_by_publication_status(): void
    {
        Sanctum::actingAs($this->createAdmin());

        EducationProgram::create([
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'publication_status' => 'published',
        ]);

        EducationProgram::create([
            'code' => 'S1-SI',
            'level' => 'S1',
            'field' => 'Sistem Informasi',
            'program_name' => 'Sarjana Sistem Informasi',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/education-programs?publication_status=published')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'S1-TI');
    }

    public function test_admin_can_filter_education_programs_by_level(): void
    {
        Sanctum::actingAs($this->createAdmin());

        EducationProgram::create([
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'publication_status' => 'draft',
        ]);

        EducationProgram::create([
            'code' => 'S2-TI',
            'level' => 'S2',
            'field' => 'Teknik Informatika',
            'program_name' => 'Magister Teknik Informatika',
            'publication_status' => 'draft',
        ]);

        $this->getJson('/api/admin/master-data/education-programs?level=S2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.level', 'S2');
    }

    public function test_admin_can_paginate_education_programs(): void
    {
        Sanctum::actingAs($this->createAdmin());

        for ($i = 0; $i < 25; $i++) {
            EducationProgram::create([
                'code' => 'prog-' . $i,
                'level' => 'S1',
                'field' => 'Teknik Informatika',
                'program_name' => 'Program ' . $i,
                'publication_status' => 'draft',
            ]);
        }

        $this->getJson('/api/admin/master-data/education-programs?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonCount(10, 'data');
    }

    public function test_invalid_per_page_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/education-programs?per_page=0')
            ->assertUnprocessable();
    }

    public function test_invalid_page_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/education-programs?page=0')
            ->assertUnprocessable();
    }
}
