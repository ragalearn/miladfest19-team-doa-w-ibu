<?php

namespace Tests\Feature\Admin\MasterData;

use App\Models\Occupation;
use App\Models\OccupationSkill;
use App\Models\Skill;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminSkillTest extends TestCase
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

    public function test_guest_cannot_access_skills_index(): void
    {
        $this->getJson('/api/admin/master-data/skills')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_skills_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/master-data/skills')
            ->assertForbidden();
    }

    public function test_admin_can_access_skills_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/skills')
            ->assertOk();
    }

    public function test_admin_can_create_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/skills', [
            'code' => 'php',
            'name' => 'PHP',
            'description' => 'Bahasa pemrograman PHP',
        ])->assertCreated()
         ->assertJsonPath('data.code', 'php');
    }

    public function test_admin_can_create_skill_without_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/master-data/skills', [
            'name' => 'Go',
            'description' => 'Bahasa pemrograman Go',
        ])->assertCreated()
         ->assertJsonPath('data.name', 'Go');
    }

    public function test_admin_cannot_create_duplicate_skill_code(): void
    {
        Sanctum::actingAs($this->createAdmin());

        Skill::create([
            'code' => 'php',
            'name' => 'PHP',
            'description' => 'Bahasa pemrograman PHP',
        ]);

        $this->postJson('/api/admin/master-data/skills', [
            'code' => 'php',
            'name' => 'PHP Dup',
        ])->assertUnprocessable()
         ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_admin_can_show_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $skill = Skill::create([
            'code' => 'php',
            'name' => 'PHP',
            'description' => 'Bahasa pemrograman PHP',
        ]);

        $this->getJson('/api/admin/master-data/skills/' . $skill->id)
            ->assertOk()
            ->assertJsonPath('data.code', 'php');
    }

    public function test_admin_cannot_show_nonexistent_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/master-data/skills/99999')
            ->assertNotFound();
    }

    public function test_admin_can_update_skill(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $skill = Skill::create([
            'code' => 'php',
            'name' => 'PHP',
            'description' => 'Bahasa pemrograman PHP',
        ]);

        $this->putJson('/api/admin/master-data/skills/' . $skill->id, [
            'name' => 'PHP Modern',
        ])->assertOk()
         ->assertJsonPath('data.name', 'PHP Modern');
    }

    public function test_admin_can_delete_skill_not_in_use(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $skill = Skill::create([
            'code' => 'php',
            'name' => 'PHP',
            'description' => 'Bahasa pemrograman PHP',
        ]);

        $this->deleteJson('/api/admin/master-data/skills/' . $skill->id)
            ->assertOk();
    }

    public function test_admin_cannot_delete_skill_in_use(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = \App\Models\OccupationCategory::create([
            'code' => 'technology',
            'name' => 'Teknologi',
            'publication_status' => 'published',
        ]);

        $subcategory = \App\Models\OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'se',
            'name' => 'Software Engineering',
            'publication_status' => 'published',
        ]);

        $group = \App\Models\OccupationGroup::create([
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

        OccupationSkill::create([
            'occupation_id' => $occupation->id,
            'skill_id' => $skill->id,
            'requirement_type' => 'required',
            'target_level' => 4,
        ]);

        $this->deleteJson('/api/admin/master-data/skills/' . $skill->id)
            ->assertStatus(409)
            ->assertJsonStructure(['message']);
    }

    public function test_admin_can_search_skills(): void
    {
        Sanctum::actingAs($this->createAdmin());

        Skill::create([
            'code' => 'php',
            'name' => 'PHP',
            'description' => 'Bahasa pemrograman PHP',
        ]);

        Skill::create([
            'code' => 'sql',
            'name' => 'SQL',
            'description' => 'Structured Query Language',
        ]);

        $this->getJson('/api/admin/master-data/skills?search=PHP')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_paginate_skills(): void
    {
        Sanctum::actingAs($this->createAdmin());

        for ($i = 0; $i < 25; $i++) {
            Skill::create([
                'code' => 'skill-' . $i,
                'name' => 'Skill ' . $i,
            ]);
        }

        $this->getJson('/api/admin/master-data/skills?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonCount(10, 'data');
    }
}
