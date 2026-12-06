<?php

namespace Tests\Feature;

use App\Models\CareerMatchingResult;
use App\Models\CareerMatchingRun;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\OccupationSkill;
use App\Models\Skill;
use App\Models\SkillGapResult;
use App\Models\User;
use App\Models\UserSkill;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** BE02-06 | Logika domain: matching, unknown(NULL) != 0, skill gap, immutability. */
class Be02DomainTest extends TestCase
{
    use RefreshDatabase;

    private function fixture(): array
    {
        $s = [];
        foreach (['s1', 's2', 's3', 's4'] as $k) {
            $s[$k] = Skill::create(['name' => strtoupper($k), 'code' => $k]);
        }
        $category = OccupationCategory::create([
            'code' => 'cat-domain',
            'name' => 'Category Domain',
            'publication_status' => 'published',
        ]);
        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-domain',
            'name' => 'Subcategory Domain',
            'publication_status' => 'published',
        ]);
        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'grp-domain',
            'name' => 'Group Domain',
            'publication_status' => 'published',
        ]);
        $occ = Occupation::create([
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'name' => 'Backend Developer',
            'slug' => 'backend-dev',
            'publication_status' => 'published',
        ]);
        OccupationSkill::create(['occupation_id' => $occ->id, 'skill_id' => $s['s1']->id, 'requirement_type' => 'required', 'target_level' => 4]);
        OccupationSkill::create(['occupation_id' => $occ->id, 'skill_id' => $s['s2']->id, 'requirement_type' => 'required', 'target_level' => 3]);
        OccupationSkill::create(['occupation_id' => $occ->id, 'skill_id' => $s['s4']->id, 'requirement_type' => 'required', 'target_level' => 4]);

        $u = User::factory()->create();
        UserSkill::create(['user_id' => $u->id, 'skill_id' => $s['s1']->id, 'current_level' => 5]);
        UserSkill::create(['user_id' => $u->id, 'skill_id' => $s['s2']->id, 'current_level' => 3]);
        UserSkill::create(['user_id' => $u->id, 'skill_id' => $s['s3']->id, 'current_level' => 1]);
        UserSkill::create(['user_id' => $u->id, 'skill_id' => $s['s4']->id, 'current_level' => null]); // unknown

        return [$u, $occ, $s];
    }

    public function test_matching_needs_minimum_known_skills(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')
            ->assertStatus(422)
            ->assertJsonPath('errors.code', 'insufficient_data');
        $this->assertSame('insufficient_data', CareerMatchingRun::first()->status);
    }

    public function test_matching_ignores_unknown_skill_instead_of_treating_it_as_zero(): void
    {
        [$u, $occ, $s] = $this->fixture();

        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $r = CareerMatchingResult::first();
        // s1 5/4 -> 1.0 ; s2 3/3 -> 1.0 ; s4 unknown dilewati => skill 100% => 0.8 * 100 = 80
        $this->assertEquals(80.0, (float) $r->score);
        $this->assertSame('high', $r->relevance_label);
        $this->assertSame([$s['s4']->id], $r->reasons['unknown_skill_ids']);
    }

    public function test_each_matching_creates_new_run_and_snapshot_is_kept(): void
    {
        [$u] = $this->fixture();
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();
        $this->postJson('/api/matching/runs')->assertCreated();

        $this->assertSame(2, CareerMatchingRun::count());
        $this->assertSame(2, \App\Models\AnalysisSnapshot::count());
    }

    public function test_skill_gap_statuses(): void
    {
        [$u, $occ, $s] = $this->fixture();
        // tambah syarat yang user belum capai: s3 butuh level 4, user level 1
        OccupationSkill::create(['occupation_id' => $occ->id, 'skill_id' => $s['s3']->id, 'requirement_type' => 'recommended', 'target_level' => 4]);

        $this->actingAs($u, 'sanctum')->postJson('/api/skill-gap', ['occupation_id' => $occ->id])->assertCreated();

        $by = SkillGapResult::all()->keyBy('skill_id');
        $this->assertSame('met', $by[$s['s1']->id]->status);
        $this->assertSame('met', $by[$s['s2']->id]->status);
        $this->assertSame('unknown', $by[$s['s4']->id]->status);
        $this->assertNull($by[$s['s4']->id]->current_level);
        $this->assertNull($by[$s['s4']->id]->gap_value);
        $this->assertSame('gap', $by[$s['s3']->id]->status);
        $this->assertSame(3, $by[$s['s3']->id]->gap_value);
    }

    public function test_matching_run_is_immutable(): void
    {
        [$u] = $this->fixture();
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $this->expectException(\LogicException::class);
        CareerMatchingRun::first()->update(['status' => 'x']);
    }

    public function test_user_cannot_read_other_users_matching_run(): void
    {
        [$u] = $this->fixture();
        $other = User::factory()->create();
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();
        $id = CareerMatchingRun::first()->id;

        $this->actingAs($other, 'sanctum')->getJson("/api/matching/runs/{$id}")->assertNotFound();
    }

    public function test_skills_level_out_of_range_is_rejected_but_null_is_allowed(): void
    {
        $u = User::factory()->create();
        $sk = Skill::create(['name' => 'PHP']);
        $this->actingAs($u, 'sanctum');

        $this->putJson('/api/me/skills', ['skills' => [['skill_id' => $sk->id, 'current_level' => 99]]])->assertStatus(422);
        $this->putJson('/api/me/skills', ['skills' => [['skill_id' => $sk->id, 'current_level' => null]]])->assertOk();
        $this->assertNull(UserSkill::first()->current_level);
    }
}
