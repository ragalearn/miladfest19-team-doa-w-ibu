<?php

namespace Tests\Feature;

use App\Models\CareerMatchingResult;
use App\Models\CareerRoadmap;
use App\Models\LearningResource;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\RoadmapProgress;
use App\Models\RoadmapStage;
use App\Models\SavedCareer;
use App\Models\Skill;
use App\Models\SkillDevelopmentGuide;
use App\Models\SkillGapResult;
use App\Models\User;
use Database\Seeders\Be02DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** BE02-04/06 | Seeder demo, roadmap, saved careers, eksplorasi, guides, alur demo. */
class Be02ContentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(Be02DemoSeeder::class);
    }

    private function demo(): User
    {
        return User::where('email', 'demo.be02@careerpath.test')->firstOrFail();
    }

    public function test_seeder_is_idempotent(): void
    {
        $counts = fn () => [CareerRoadmap::count(), RoadmapStage::count(), LearningResource::count(),
            SkillDevelopmentGuide::count(), Skill::count(), Occupation::count(), User::count()];
        $before = $counts();
        $this->seed(Be02DemoSeeder::class);

        $this->assertSame($before, $counts());
        $this->assertSame(3, RoadmapStage::count());
    }

    public function test_roadmap_template_lists_ordered_stages_and_hides_drafts(): void
    {
        $this->actingAs($this->demo(), 'sanctum');
        $this->getJson('/api/roadmaps')->assertOk()->assertJsonCount(1, 'data');

        $id = CareerRoadmap::first()->id;
        $this->getJson("/api/roadmaps/{$id}")->assertOk()
            ->assertJsonCount(3, 'data.stages')
            ->assertJsonPath('data.stages.0.sequence_order', 1);

        CareerRoadmap::first()->update(['publication_status' => 'draft']);
        $this->getJson("/api/roadmaps/{$id}")->assertNotFound();
        $this->getJson('/api/roadmaps')->assertJsonCount(0, 'data');
    }

    public function test_user_roadmap_progress_and_ownership(): void
    {
        $this->actingAs($this->demo(), 'sanctum');
        $res = $this->postJson('/api/me/roadmaps', ['roadmap_id' => CareerRoadmap::first()->id])
            ->assertCreated()->assertJsonCount(3, 'data.progress');
        $urId = $res->json('data.id');
        $stageId = RoadmapStage::orderBy('sequence_order')->first()->id;

        $this->patchJson("/api/me/roadmaps/{$urId}/stages/{$stageId}", ['status' => 'done'])->assertOk();
        $this->assertSame('done', RoadmapProgress::where('stage_id', $stageId)->first()->status);
        $this->patchJson("/api/me/roadmaps/{$urId}/stages/{$stageId}", ['status' => 'selesai-banget'])->assertStatus(422);

        $other = User::factory()->create();
        $this->actingAs($other, 'sanctum')
            ->patchJson("/api/me/roadmaps/{$urId}/stages/{$stageId}", ['status' => 'not_started'])->assertNotFound();
        $this->getJson("/api/me/roadmaps/{$urId}")->assertNotFound();
        $this->assertSame('done', RoadmapProgress::where('stage_id', $stageId)->first()->status);
    }

    public function test_saved_careers_unique_private_and_published_only(): void
    {
        $occ = Occupation::where('slug', 'demo-backend-developer')->first();
        $this->actingAs($this->demo(), 'sanctum');
        $this->postJson('/api/saved-careers', ['occupation_id' => $occ->id])->assertCreated();
        $this->postJson('/api/saved-careers', ['occupation_id' => $occ->id])->assertCreated();
        $this->assertSame(1, SavedCareer::count());

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson('/api/saved-careers')->assertOk()->assertJsonCount(0, 'data');

        $draftCategory = OccupationCategory::create([
            'code' => 'cat-draft',
            'name' => 'Category Draft',
            'publication_status' => 'draft',
        ]);
        $draftSubcategory = OccupationSubcategory::create([
            'category_id' => $draftCategory->id,
            'code' => 'sub-draft',
            'name' => 'Subcategory Draft',
            'publication_status' => 'draft',
        ]);
        $draftGroup = OccupationGroup::create([
            'subcategory_id' => $draftSubcategory->id,
            'code' => 'grp-draft',
            'name' => 'Group Draft',
            'publication_status' => 'draft',
        ]);
        $draft = Occupation::create([
            'group_id' => $draftGroup->id,
            'code' => 'draft-job',
            'name' => 'Draft Job',
            'slug' => 'draft-job',
            'publication_status' => 'draft',
        ]);
        $this->postJson('/api/saved-careers', ['occupation_id' => $draft->id])->assertNotFound();
    }

    public function test_exploration_returns_published_without_personal_score(): void
    {
        $hiddenCategory = OccupationCategory::create([
            'code' => 'cat-hidden',
            'name' => 'Category Hidden',
            'publication_status' => 'draft',
        ]);
        $hiddenSubcategory = OccupationSubcategory::create([
            'category_id' => $hiddenCategory->id,
            'code' => 'sub-hidden',
            'name' => 'Subcategory Hidden',
            'publication_status' => 'draft',
        ]);
        $hiddenGroup = OccupationGroup::create([
            'subcategory_id' => $hiddenSubcategory->id,
            'code' => 'grp-hidden',
            'name' => 'Group Hidden',
            'publication_status' => 'draft',
        ]);
        Occupation::create([
            'group_id' => $hiddenGroup->id,
            'code' => 'backend-hidden',
            'name' => 'Backend Hidden',
            'slug' => 'backend-hidden',
            'publication_status' => 'draft',
        ]);
        $this->actingAs($this->demo(), 'sanctum');

        $this->postJson('/api/exploration-sessions', ['q' => 'Backend'])
            ->assertCreated()
            ->assertJsonCount(1, 'data.results')
            ->assertJsonPath('data.results.0.occupation.slug', 'demo-backend-developer')
            ->assertJsonMissingPath('data.results.0.score');
    }

    public function test_skill_guides_only_published(): void
    {
        $skill = Skill::where('code', 'demo-php')->first();
        $this->actingAs($this->demo(), 'sanctum');
        $this->getJson("/api/skill-guides?skill_id={$skill->id}")->assertOk()
            ->assertJsonCount(1, 'data.guides')->assertJsonCount(1, 'data.resources');

        SkillDevelopmentGuide::query()->update(['publication_status' => 'draft']);
        $this->getJson("/api/skill-guides?skill_id={$skill->id}")->assertJsonCount(0, 'data.guides');
        $this->getJson('/api/skill-guides')->assertStatus(422);
    }

    public function test_demo_user_full_flow_matching_then_skill_gap(): void
    {
        $occ = Occupation::where('slug', 'demo-backend-developer')->first();
        $this->actingAs($this->demo(), 'sanctum');
        $this->getJson('/api/me/readiness')->assertJsonPath('data.ready_for_matching', true);

        $this->postJson('/api/matching/runs')->assertCreated();
        // php 4/4, sql 3/3, git 2/2 terpenuhi; api (NULL) & test (tak ada) = unknown, dilewati => 80
        $this->assertEquals(80.0, (float) CareerMatchingResult::first()->score);

        $this->postJson('/api/skill-gap', ['occupation_id' => $occ->id])->assertCreated();
        $api = SkillGapResult::where('skill_id', Skill::where('code', 'demo-api')->value('id'))->first();
        $this->assertSame('unknown', $api->status);
        $this->assertNull($api->current_level);
    }
}
