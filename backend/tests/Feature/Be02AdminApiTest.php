<?php

namespace Tests\Feature;

use App\Models\CareerRoadmap;
use App\Models\LearningResource;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\RoadmapProgress;
use App\Models\RoadmapStage;
use App\Models\Skill;
use App\Models\SkillDevelopmentGuide;
use App\Models\User;
use App\Models\UserRoadmap;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

/**
 * BE02-ADMIN | API admin: dilindungi flag + Gate (permission dari BE-01). Di test, Gate didefinisikan lokal
 * HANYA untuk pengujian; di aplikasi sebenarnya ability berasal dari BE-01.
 */
class Be02AdminApiTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'careerpath.admin.enabled' => true,
            'careerpath.admin.ability' => 'manage-be02-content',
            'careerpath.published_status' => 'published',
        ]);
        $this->admin = User::factory()->create(['email' => 'admin@careerpath.test']);
        Gate::define('manage-be02-content', fn (User $u) => $u->email === 'admin@careerpath.test');
    }

    private function asAdmin(): static
    {
        return $this->actingAs($this->admin, 'sanctum');
    }

    private function occ(): Occupation
    {
        $category = OccupationCategory::create([
            'code' => 'cat-admin',
            'name' => 'Category Admin',
            'publication_status' => 'published',
        ]);
        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-admin',
            'name' => 'Subcategory Admin',
            'publication_status' => 'published',
        ]);
        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'grp-admin',
            'name' => 'Group Admin',
            'publication_status' => 'published',
        ]);

        return Occupation::create([
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-dev',
            'name' => 'Backend Dev',
            'publication_status' => 'published',
        ]);
    }

    // ---------- Akses ----------

    public function test_admin_api_is_hidden_when_disabled(): void
    {
        config(['careerpath.admin.enabled' => false]);

        $this->asAdmin()->getJson('/api/admin/skill-guides')->assertNotFound();
    }

    public function test_guest_is_unauthorized_and_normal_user_is_forbidden(): void
    {
        $this->getJson('/api/admin/roadmaps')->assertUnauthorized();

        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/admin/roadmaps')
            ->assertForbidden()
            ->assertJsonPath('data', null)
            ->assertJsonMissingPath('success');
    }

    public function test_denied_by_default_when_ability_is_not_defined(): void
    {
        config(['careerpath.admin.ability' => 'ability-yang-belum-ada']);

        $this->asAdmin()->getJson('/api/admin/skill-guides')->assertForbidden();
    }

    // ---------- Guides ----------

    public function test_guide_crud_defaults_to_draft_and_validates(): void
    {
        $sk = Skill::create(['name' => 'PHP']);
        $this->asAdmin();

        $id = $this->postJson('/api/admin/skill-guides', ['skill_id' => $sk->id, 'objective' => 'Pahami dasar PHP'])
            ->assertCreated()
            ->assertJsonPath('data.publication_status', 'draft')
            ->json('data.id');

        $this->postJson('/api/admin/skill-guides', ['skill_id' => $sk->id])->assertStatus(422);            // objective wajib
        $this->postJson('/api/admin/skill-guides', ['skill_id' => 999999, 'objective' => 'x'])->assertStatus(422);
        $this->postJson('/api/admin/skill-guides', ['skill_id' => $sk->id, 'objective' => 'x', 'publication_status' => 'live'])->assertStatus(422);
        $this->postJson('/api/admin/skill-guides', ['skill_id' => $sk->id, 'objective' => 'x', 'target_level' => 99])->assertStatus(422);

        $this->putJson("/api/admin/skill-guides/{$id}", ['skill_id' => $sk->id, 'objective' => 'Revisi', 'publication_status' => 'published'])
            ->assertOk()->assertJsonPath('data.publication_status', 'published');

        $this->getJson("/api/admin/skill-guides/{$id}")->assertOk()->assertJsonPath('data.objective', 'Revisi');
        $this->getJson('/api/admin/skill-guides?publication_status=draft')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/admin/skill-guides?skill_id={$sk->id}")->assertOk()->assertJsonPath('meta.total', 1);

        $this->deleteJson("/api/admin/skill-guides/{$id}")->assertOk();
        $this->getJson("/api/admin/skill-guides/{$id}")->assertNotFound();
    }

    public function test_draft_guide_is_hidden_from_users_until_published(): void
    {
        $sk = Skill::create(['name' => 'PHP']);
        $this->asAdmin();
        $id = $this->postJson('/api/admin/skill-guides', ['skill_id' => $sk->id, 'objective' => 'Dasar PHP'])->json('data.id');

        $user = User::factory()->create();
        $this->actingAs($user, 'sanctum')->getJson("/api/skill-guides?skill_id={$sk->id}")->assertJsonCount(0, 'data.guides');

        $this->asAdmin()->putJson("/api/admin/skill-guides/{$id}", ['skill_id' => $sk->id, 'objective' => 'Dasar PHP', 'publication_status' => 'published'])->assertOk();
        $this->actingAs($user, 'sanctum')->getJson("/api/skill-guides?skill_id={$sk->id}")->assertJsonCount(1, 'data.guides');
    }

    // ---------- Learning resources ----------

    public function test_resource_crud_and_validation(): void
    {
        $this->asAdmin();

        $id = $this->postJson('/api/admin/learning-resources', ['name' => 'Laravel Docs', 'type' => 'documentation', 'url' => 'https://laravel.com/docs'])
            ->assertCreated()->assertJsonPath('data.publication_status', 'draft')->json('data.id');

        $this->postJson('/api/admin/learning-resources', ['name' => 'Tanpa type'])->assertStatus(422);
        $this->postJson('/api/admin/learning-resources', ['name' => 'URL salah', 'type' => 'video', 'url' => 'bukan-url'])->assertStatus(422);

        $this->putJson("/api/admin/learning-resources/{$id}", ['name' => 'Laravel Docs v2', 'type' => 'documentation'])
            ->assertOk()->assertJsonPath('data.name', 'Laravel Docs v2');

        $this->deleteJson("/api/admin/learning-resources/{$id}")->assertOk();
        $this->assertNull(LearningResource::find($id));
    }

    public function test_resource_used_by_a_stage_cannot_be_deleted(): void
    {
        $occ = $this->occ();
        $res = LearningResource::create(['name' => 'Kursus', 'type' => 'course', 'publication_status' => 'draft']);
        $rm = CareerRoadmap::create(['occupation_id' => $occ->id, 'title' => 'RM', 'publication_status' => 'draft']);
        $this->asAdmin();
        $this->postJson("/api/admin/roadmaps/{$rm->id}/stages", [
            'sequence_order' => 1, 'title' => 'T1', 'objective' => 'O1', 'resource_ids' => [$res->id],
        ])->assertCreated();

        $this->deleteJson("/api/admin/learning-resources/{$res->id}")->assertStatus(409);
        $this->assertNotNull(LearningResource::find($res->id));
    }

    // ---------- Roadmap & tahap ----------

    public function test_roadmap_cannot_be_published_without_stages_then_can_with_stage(): void
    {
        $occ = $this->occ();
        $sk = Skill::create(['name' => 'SQL']);
        $this->asAdmin();

        $this->postJson('/api/admin/roadmaps', ['occupation_id' => $occ->id, 'title' => 'RM', 'publication_status' => 'published'])
            ->assertStatus(422)->assertJsonPath('errors.code', 'roadmap_has_no_stages');

        $rmId = $this->postJson('/api/admin/roadmaps', ['occupation_id' => $occ->id, 'title' => 'Roadmap Backend'])
            ->assertCreated()->assertJsonPath('data.publication_status', 'draft')->json('data.id');

        $this->putJson("/api/admin/roadmaps/{$rmId}", ['occupation_id' => $occ->id, 'title' => 'Roadmap Backend', 'publication_status' => 'published'])
            ->assertStatus(422);

        $this->postJson("/api/admin/roadmaps/{$rmId}/stages", [
            'sequence_order' => 1, 'title' => 'Dasar', 'objective' => 'Kuasai dasar', 'estimated_weeks' => 4, 'skill_ids' => [$sk->id],
        ])->assertCreated()->assertJsonPath('data.skills.0.id', $sk->id);

        $this->putJson("/api/admin/roadmaps/{$rmId}", ['occupation_id' => $occ->id, 'title' => 'Roadmap Backend', 'publication_status' => 'published'])
            ->assertOk()->assertJsonPath('data.publication_status', 'published');

        // kini terlihat oleh user
        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/roadmaps')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_stage_validation_duplicate_order_and_update(): void
    {
        $occ = $this->occ();
        $rm = CareerRoadmap::create(['occupation_id' => $occ->id, 'title' => 'RM', 'publication_status' => 'draft']);
        $this->asAdmin();

        $s1 = $this->postJson("/api/admin/roadmaps/{$rm->id}/stages", ['sequence_order' => 1, 'title' => 'A', 'objective' => 'a'])
            ->assertCreated()->json('data.id');
        $s2 = $this->postJson("/api/admin/roadmaps/{$rm->id}/stages", ['sequence_order' => 2, 'title' => 'B', 'objective' => 'b'])
            ->assertCreated()->json('data.id');

        // urutan duplikat ditolak, tetapi mengubah tahap sendiri dengan urutan yang sama boleh
        $this->postJson("/api/admin/roadmaps/{$rm->id}/stages", ['sequence_order' => 1, 'title' => 'C', 'objective' => 'c'])->assertStatus(422);
        $this->putJson("/api/admin/roadmaps/{$rm->id}/stages/{$s1}", ['sequence_order' => 1, 'title' => 'A baru', 'objective' => 'a'])
            ->assertOk()->assertJsonPath('data.title', 'A baru');
        $this->putJson("/api/admin/roadmaps/{$rm->id}/stages/{$s2}", ['sequence_order' => 1, 'title' => 'B', 'objective' => 'b'])->assertStatus(422);

        // validasi lain
        $this->postJson("/api/admin/roadmaps/{$rm->id}/stages", ['sequence_order' => 3, 'title' => 'D'])->assertStatus(422);
        $this->postJson("/api/admin/roadmaps/{$rm->id}/stages", ['sequence_order' => 3, 'title' => 'D', 'objective' => 'd', 'skill_ids' => [999999]])->assertStatus(422);
        $this->postJson('/api/admin/roadmaps/999999/stages', ['sequence_order' => 1, 'title' => 'X', 'objective' => 'x'])->assertNotFound();
    }

    public function test_stage_of_another_roadmap_cannot_be_modified_through_wrong_roadmap_id(): void
    {
        $occ = $this->occ();
        $a = CareerRoadmap::create(['occupation_id' => $occ->id, 'title' => 'A', 'publication_status' => 'draft']);
        $b = CareerRoadmap::create(['occupation_id' => $occ->id, 'title' => 'B', 'publication_status' => 'draft']);
        $stageOfA = RoadmapStage::create(['roadmap_id' => $a->id, 'sequence_order' => 1, 'title' => 'S', 'objective' => 'o']);
        $this->asAdmin();

        $this->putJson("/api/admin/roadmaps/{$b->id}/stages/{$stageOfA->id}", ['sequence_order' => 1, 'title' => 'Hack', 'objective' => 'o'])->assertNotFound();
        $this->deleteJson("/api/admin/roadmaps/{$b->id}/stages/{$stageOfA->id}")->assertNotFound();
        $this->assertSame('S', $stageOfA->fresh()->title);
    }

    public function test_roadmap_used_by_user_and_stage_with_progress_cannot_be_deleted(): void
    {
        $occ = $this->occ();
        $rm = CareerRoadmap::create(['occupation_id' => $occ->id, 'title' => 'RM', 'publication_status' => 'draft']);
        $st = RoadmapStage::create(['roadmap_id' => $rm->id, 'sequence_order' => 1, 'title' => 'S', 'objective' => 'o']);
        $user = User::factory()->create();
        $ur = UserRoadmap::create(['user_id' => $user->id, 'roadmap_id' => $rm->id]);
        RoadmapProgress::create(['user_roadmap_id' => $ur->id, 'stage_id' => $st->id, 'status' => 'not_started']);
        $this->asAdmin();

        $this->deleteJson("/api/admin/roadmaps/{$rm->id}/stages/{$st->id}")->assertStatus(409);
        $this->deleteJson("/api/admin/roadmaps/{$rm->id}")->assertStatus(409);
        $this->assertNotNull(CareerRoadmap::find($rm->id));
        $this->assertNotNull(RoadmapStage::find($st->id));
    }

    public function test_unused_roadmap_can_be_deleted_with_its_stages(): void
    {
        $occ = $this->occ();
        $rm = CareerRoadmap::create(['occupation_id' => $occ->id, 'title' => 'RM', 'publication_status' => 'draft']);
        RoadmapStage::create(['roadmap_id' => $rm->id, 'sequence_order' => 1, 'title' => 'S', 'objective' => 'o']);

        $this->asAdmin()->deleteJson("/api/admin/roadmaps/{$rm->id}")->assertOk();

        $this->assertNull(CareerRoadmap::find($rm->id));
        $this->assertSame(0, RoadmapStage::count());
    }

    public function test_last_stage_of_published_roadmap_cannot_be_deleted(): void
    {
        $occ = $this->occ();
        $rm = CareerRoadmap::create(['occupation_id' => $occ->id, 'title' => 'RM', 'publication_status' => 'published']);
        $st = RoadmapStage::create(['roadmap_id' => $rm->id, 'sequence_order' => 1, 'title' => 'S', 'objective' => 'o']);

        $this->asAdmin()->deleteJson("/api/admin/roadmaps/{$rm->id}/stages/{$st->id}")->assertStatus(409);
        $this->assertNotNull(RoadmapStage::find($st->id));
    }

    public function test_admin_lists_are_paginated(): void
    {
        $occ = $this->occ();
        for ($i = 1; $i <= 25; $i++) {
            CareerRoadmap::create(['occupation_id' => $occ->id, 'title' => "RM {$i}", 'publication_status' => 'draft']);
        }

        $this->asAdmin()->getJson('/api/admin/roadmaps')
            ->assertOk()->assertJsonCount(20, 'data')->assertJsonPath('meta.total', 25);
        $this->getJson('/api/admin/roadmaps?per_page=5&page=2')->assertOk()->assertJsonCount(5, 'data')->assertJsonPath('meta.current_page', 2);
    }
}
