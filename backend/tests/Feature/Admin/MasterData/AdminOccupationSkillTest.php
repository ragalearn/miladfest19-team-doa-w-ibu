<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSkill;
use App\Models\OccupationSubcategory;
use App\Models\Skill;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminOccupationSkillTest extends TestCase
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

    private function createOccupationAndSkill(): array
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

        $skill = Skill::create([
            'code' => 'php',
            'name' => 'PHP',
            'description' => 'Bahasa pemrograman PHP',
        ]);

        return [
            'occupation' => $occupation,
            'skill' => $skill,
        ];
    }

    public function test_guest_cannot_access_occupation_skills_index(): void
    {
        $this->getJson('/api/admin/master-data/occupation-skills')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_occupation_skills_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/occupation-skills')
            ->assertForbidden();
    }

    public function test_admin_can_access_occupation_skills_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/occupation-skills')
            ->assertOk();
    }

    public function test_admin_can_create_occupation_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndSkill();

        $this->postJson('/api/admin/master-data/occupation-skills', [
            'occupation_id' => $data['occupation']->id,
            'skill_id' => $data['skill']->id,
            'requirement_type' => 'required',
            'target_level' => 4,
            'priority' => 1,
        ])->assertCreated()
         ->assertJsonPath('data.requirement_type', 'required')
         ->assertJsonPath('data.target_level', 4)
         ->assertJsonPath('data.priority', 1);
    }

    public function test_admin_cannot_create_duplicate_occupation_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndSkill();

        OccupationSkill::create([
            'occupation_id' => $data['occupation']->id,
            'skill_id' => $data['skill']->id,
            'requirement_type' => 'required',
            'target_level' => 4,
        ]);

        $this->postJson('/api/admin/master-data/occupation-skills', [
            'occupation_id' => $data['occupation']->id,
            'skill_id' => $data['skill']->id,
            'requirement_type' => 'recommended',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['occupation_id']]);
    }

    public function test_admin_cannot_create_occupation_skill_with_invalid_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $skill = Skill::create([
            'code' => 'php',
            'name' => 'PHP',
        ]);

        $this->postJson('/api/admin/master-data/occupation-skills', [
            'occupation_id' => 99999,
            'skill_id' => $skill->id,
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['occupation_id']]);
    }

    public function test_admin_cannot_create_occupation_skill_with_invalid_skill(): void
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

        $this->postJson('/api/admin/master-data/occupation-skills', [
            'occupation_id' => $occupation->id,
            'skill_id' => 99999,
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['skill_id']]);
    }

    public function test_admin_can_show_occupation_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndSkill();

        $occupationSkill = OccupationSkill::create([
            'occupation_id' => $data['occupation']->id,
            'skill_id' => $data['skill']->id,
            'requirement_type' => 'required',
            'target_level' => 4,
        ]);

        $this->getJson('/api/admin/master-data/occupation-skills/' . $occupationSkill->id)
            ->assertOk()
            ->assertJsonPath('data.requirement_type', 'required');
    }

    public function test_admin_cannot_show_nonexistent_occupation_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/occupation-skills/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_occupation_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndSkill();

        $occupationSkill = OccupationSkill::create([
            'occupation_id' => $data['occupation']->id,
            'skill_id' => $data['skill']->id,
            'requirement_type' => 'required',
            'target_level' => 4,
        ]);

        $this->putJson('/api/admin/master-data/occupation-skills/' . $occupationSkill->id, [
            'requirement_type' => 'recommended',
            'target_level' => 3,
            'priority' => 2,
        ])->assertOk()
         ->assertJsonPath('data.requirement_type', 'recommended')
         ->assertJsonPath('data.target_level', 3)
         ->assertJsonPath('data.priority', 2);
    }

    public function test_admin_can_delete_occupation_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndSkill();

        $occupationSkill = OccupationSkill::create([
            'occupation_id' => $data['occupation']->id,
            'skill_id' => $data['skill']->id,
            'requirement_type' => 'required',
            'target_level' => 4,
        ]);

        $this->deleteJson('/api/admin/master-data/occupation-skills/' . $occupationSkill->id)
            ->assertOk();
    }

    public function test_admin_cannot_delete_nonexistent_occupation_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->deleteJson('/api/admin/master-data/occupation-skills/99999')
            ->assertNotFound();
    }

    public function test_admin_can_filter_occupation_skills_by_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndSkill();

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

        $skill2 = Skill::create([
            'code' => 'anatomy',
            'name' => 'Anatomy',
        ]);

        OccupationSkill::create([
            'occupation_id' => $data['occupation']->id,
            'skill_id' => $data['skill']->id,
            'requirement_type' => 'required',
        ]);

        OccupationSkill::create([
            'occupation_id' => $occupation2->id,
            'skill_id' => $skill2->id,
            'requirement_type' => 'required',
        ]);

        $this->getJson('/api/admin/master-data/occupation-skills?occupation_id=' . $data['occupation']->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.occupation_id', $data['occupation']->id);
    }

    public function test_admin_can_filter_occupation_skills_by_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndSkill();

        OccupationSkill::create([
            'occupation_id' => $data['occupation']->id,
            'skill_id' => $data['skill']->id,
            'requirement_type' => 'required',
        ]);

        $this->getJson('/api/admin/master-data/occupation-skills?skill_id=' . $data['skill']->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.skill_id', $data['skill']->id);
    }

    public function test_admin_can_paginate_occupation_skills(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $data = $this->createOccupationAndSkill();

        for ($i = 0; $i < 25; $i++) {
            $skill = Skill::create([
                'code' => 'skill-' . $i,
                'name' => 'Skill ' . $i,
            ]);

            OccupationSkill::create([
                'occupation_id' => $data['occupation']->id,
                'skill_id' => $skill->id,
                'requirement_type' => 'recommended',
                'target_level' => 3,
            ]);
        }

        $this->getJson('/api/admin/master-data/occupation-skills?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonCount(10, 'data');
    }
}
