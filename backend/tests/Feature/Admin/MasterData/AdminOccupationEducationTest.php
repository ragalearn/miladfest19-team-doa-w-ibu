<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\EducationProgram;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationEducation;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminOccupationEducationTest extends TestCase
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

    private function createOccupationAndEducationProgram(): array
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

        $educationProgram = EducationProgram::create([
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'publication_status' => 'published',
        ]);

        return [
            'occupation' => $occupation,
            'education_program' => $educationProgram,
        ];
    }

    public function test_guest_cannot_access_occupation_educations_index(): void
    {
        $this->getJson('/api/admin/master-data/occupation-educations')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_occupation_educations_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/occupation-educations')
            ->assertForbidden();
    }

    public function test_admin_can_access_occupation_educations_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/occupation-educations')
            ->assertOk();
    }

    public function test_admin_can_create_occupation_education(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndEducationProgram();

        $this->postJson('/api/admin/master-data/occupation-educations', [
            'occupation_id' => $data['occupation']->id,
            'education_program_id' => $data['education_program']->id,
            'relationship_type' => 'Formal',
            'is_mandatory' => true,
            'rationale' => 'Diperlukan untuk lulusan S1 TI',
        ])->assertCreated()
         ->assertJsonPath('data.relationship_type', 'Formal')
         ->assertJsonPath('data.is_mandatory', true);
    }

    public function test_admin_cannot_create_duplicate_occupation_education(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndEducationProgram();

        OccupationEducation::create([
            'occupation_id' => $data['occupation']->id,
            'education_program_id' => $data['education_program']->id,
            'relationship_type' => 'Formal',
        ]);

        $this->postJson('/api/admin/master-data/occupation-educations', [
            'occupation_id' => $data['occupation']->id,
            'education_program_id' => $data['education_program']->id,
            'relationship_type' => 'Relevant',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['occupation_id']]);
    }

    public function test_admin_cannot_create_occupation_education_with_invalid_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $educationProgram = EducationProgram::create([
            'code' => 'S1-TI',
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/master-data/occupation-educations', [
            'occupation_id' => 99999,
            'education_program_id' => $educationProgram->id,
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['occupation_id']]);
    }

    public function test_admin_cannot_create_occupation_education_with_invalid_education_program(): void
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

        $this->postJson('/api/admin/master-data/occupation-educations', [
            'occupation_id' => $occupation->id,
            'education_program_id' => 99999,
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['education_program_id']]);
    }

    public function test_admin_cannot_create_occupation_education_with_invalid_relationship_type(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndEducationProgram();

        $this->postJson('/api/admin/master-data/occupation-educations', [
            'occupation_id' => $data['occupation']->id,
            'education_program_id' => $data['education_program']->id,
            'relationship_type' => 'invalid_type',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['relationship_type']]);
    }

    public function test_admin_can_show_occupation_education(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndEducationProgram();

        $education = OccupationEducation::create([
            'occupation_id' => $data['occupation']->id,
            'education_program_id' => $data['education_program']->id,
            'relationship_type' => 'Formal',
        ]);

        $this->getJson('/api/admin/master-data/occupation-educations/' . $education->id)
            ->assertOk()
            ->assertJsonPath('data.relationship_type', 'Formal');
    }

    public function test_admin_cannot_show_nonexistent_occupation_education(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/occupation-educations/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_occupation_education(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndEducationProgram();

        $education = OccupationEducation::create([
            'occupation_id' => $data['occupation']->id,
            'education_program_id' => $data['education_program']->id,
            'relationship_type' => 'Formal',
        ]);

        $this->putJson('/api/admin/master-data/occupation-educations/' . $education->id, [
            'relationship_type' => 'Relevant',
            'is_mandatory' => false,
        ])->assertOk()
         ->assertJsonPath('data.relationship_type', 'Relevant')
         ->assertJsonPath('data.is_mandatory', false);
    }

    public function test_admin_can_delete_occupation_education(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndEducationProgram();

        $education = OccupationEducation::create([
            'occupation_id' => $data['occupation']->id,
            'education_program_id' => $data['education_program']->id,
            'relationship_type' => 'Formal',
        ]);

        $this->deleteJson('/api/admin/master-data/occupation-educations/' . $education->id)
            ->assertOk();
    }

    public function test_admin_cannot_delete_nonexistent_occupation_education(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->deleteJson('/api/admin/master-data/occupation-educations/99999')
            ->assertNotFound();
    }

    public function test_admin_can_filter_occupation_educations_by_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndEducationProgram();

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

        $educationProgram2 = EducationProgram::create([
            'code' => 'S1-MED',
            'level' => 'S1',
            'field' => 'Medicine',
            'program_name' => 'Sarjana Kedokteran',
            'publication_status' => 'published',
        ]);

        OccupationEducation::create([
            'occupation_id' => $data['occupation']->id,
            'education_program_id' => $data['education_program']->id,
            'relationship_type' => 'Formal',
        ]);

        OccupationEducation::create([
            'occupation_id' => $occupation2->id,
            'education_program_id' => $educationProgram2->id,
            'relationship_type' => 'Relevant',
        ]);

        $this->getJson('/api/admin/master-data/occupation-educations?occupation_id=' . $data['occupation']->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.occupation_id', $data['occupation']->id);
    }

    public function test_admin_can_paginate_occupation_educations(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndEducationProgram();

        for ($i = 0; $i < 25; $i++) {
            $ep = EducationProgram::create([
                'code' => 'ep-' . $i,
                'level' => 'S1',
                'field' => 'Teknik Informatika',
                'program_name' => 'Program ' . $i,
                'publication_status' => 'published',
            ]);

            OccupationEducation::create([
                'occupation_id' => $data['occupation']->id,
                'education_program_id' => $ep->id,
                'relationship_type' => 'Relevant',
            ]);
        }

        $this->getJson('/api/admin/master-data/occupation-educations?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonCount(10, 'data');
    }
}
