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
use App\Models\User;
use App\Models\UserSkill;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * BE02-06 | Edge case matching. Nilai config dikunci di setUp supaya test tidak ikut pecah
 * bila Project Lead mengubah nilai provisional (API-OD-05/06) di config/careerpath.php.
 */
class Be02MatchingEdgeTest extends TestCase
{
    use RefreshDatabase;

    protected ?OccupationGroup $group = null;

    protected function setUp(): void
    {
        parent::setUp();
        $this->group = null;
        config([
            'careerpath.matching.min_known_skills' => 3,
            'careerpath.matching.weights' => ['skill' => 0.8, 'interest' => 0.2],
            'careerpath.matching.labels' => [
                ['min' => 70, 'label' => 'high'],
                ['min' => 40, 'label' => 'medium'],
                ['min' => 0, 'label' => 'low'],
            ],
            'careerpath.published_status' => 'published',
        ]);
    }

    private function skills(int $n = 4): array
    {
        $out = [];
        for ($i = 1; $i <= $n; $i++) {
            $out[$i] = Skill::create(['name' => "EdgeSkill{$i}"]);
        }

        return $out;
    }

    private function occ(string $name, string $status = 'published'): Occupation
    {
        if ($this->group === null) {
            $category = OccupationCategory::create([
                'code' => 'cat-edge',
                'name' => 'Category Edge',
                'publication_status' => 'published',
            ]);
            $subcategory = OccupationSubcategory::create([
                'category_id' => $category->id,
                'code' => 'sub-edge',
                'name' => 'Subcategory Edge',
                'publication_status' => 'published',
            ]);
            $this->group = OccupationGroup::create([
                'subcategory_id' => $subcategory->id,
                'code' => 'grp-edge',
                'name' => 'Group Edge',
                'publication_status' => 'published',
            ]);
        }

        return Occupation::create([
            'group_id' => $this->group->id,
            'code' => str($name)->slug()->toString(),
            'name' => $name,
            'slug' => str($name)->slug()->toString(),
            'publication_status' => $status,
        ]);
    }

    private function req(Occupation $o, Skill $s, int $target, string $type = 'required'): void
    {
        OccupationSkill::create([
            'occupation_id' => $o->id, 'skill_id' => $s->id, 'requirement_type' => $type, 'target_level' => $target,
        ]);
    }

    private function userWith(array $levels): User
    {
        $u = User::factory()->create();
        foreach ($levels as $skillId => $level) {
            UserSkill::create(['user_id' => $u->id, 'skill_id' => $skillId, 'current_level' => $level]);
        }

        return $u;
    }

    public function test_level_zero_counts_as_known_but_null_does_not(): void
    {
        $s = $this->skills(3);
        $occ = $this->occ('Backend Dev');
        $this->req($occ, $s[1], 4);

        // 3 skill level 0 => dianggap DIKETAHUI (0 bukan unknown) => matching jalan, skor 0
        $zero = $this->userWith([$s[1]->id => 0, $s[2]->id => 0, $s[3]->id => 0]);
        $this->actingAs($zero, 'sanctum')->getJson('/api/me/readiness')
            ->assertJsonPath('data.ready_for_matching', true)
            ->assertJsonPath('data.known_skill_count', 3);
        $this->postJson('/api/matching/runs')->assertCreated();
        $r = CareerMatchingResult::firstOrFail();
        $this->assertEquals(0.0, (float) $r->score);
        $this->assertSame('low', $r->relevance_label);

        // 3 skill NULL => unknown => data tidak cukup
        $unknown = $this->userWith([$s[1]->id => null, $s[2]->id => null, $s[3]->id => null]);
        $this->actingAs($unknown, 'sanctum')->postJson('/api/matching/runs')
            ->assertStatus(422)
            ->assertJsonPath('errors.code', 'insufficient_data');
    }

    public function test_exactly_at_minimum_passes_and_one_below_fails(): void
    {
        $s = $this->skills(3);
        $occ = $this->occ('Backend Dev');
        $this->req($occ, $s[1], 3);

        $two = $this->userWith([$s[1]->id => 3, $s[2]->id => 3]);
        $this->actingAs($two, 'sanctum')->postJson('/api/matching/runs')->assertStatus(422);

        $three = $this->userWith([$s[1]->id => 3, $s[2]->id => 3, $s[3]->id => 3]);
        $this->actingAs($three, 'sanctum')->postJson('/api/matching/runs')->assertCreated();
    }

    public function test_insufficient_data_run_is_recorded_without_results(): void
    {
        $u = User::factory()->create();

        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertStatus(422);

        $run = CareerMatchingRun::where('user_id', $u->id)->firstOrFail();
        $this->assertSame('insufficient_data', $run->status);
        $this->assertSame(0, CareerMatchingResult::count());
        $this->assertSame(1, \App\Models\AnalysisSnapshot::count());
    }

    public function test_occupation_without_skill_requirements_is_skipped(): void
    {
        $s = $this->skills(3);
        $this->occ('Tanpa Syarat'); // tidak punya occupation_skills
        $withReq = $this->occ('Dengan Syarat');
        $this->req($withReq, $s[1], 3);

        $u = $this->userWith([$s[1]->id => 3, $s[2]->id => 3, $s[3]->id => 3]);
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $this->assertSame(1, CareerMatchingResult::count());
        $this->assertSame($withReq->id, CareerMatchingResult::first()->occupation_id);
    }

    public function test_occupation_whose_required_skills_are_all_unknown_is_skipped(): void
    {
        $s = $this->skills(4);
        $unknownOnly = $this->occ('Hanya Skill Tak Dikenal');
        $this->req($unknownOnly, $s[4], 3); // user belum isi skill 4 sama sekali
        $known = $this->occ('Skill Dikenal');
        $this->req($known, $s[1], 3);

        $u = $this->userWith([$s[1]->id => 3, $s[2]->id => 3, $s[3]->id => 3]);
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $ids = CareerMatchingResult::pluck('occupation_id')->all();
        $this->assertSame([$known->id], $ids, 'profesi yang semua syaratnya unknown tidak boleh diberi skor');
    }

    public function test_only_published_occupations_are_matched(): void
    {
        $s = $this->skills(3);
        $pub = $this->occ('Published Job');
        $draft = $this->occ('Draft Job', 'draft');
        $this->req($pub, $s[1], 3);
        $this->req($draft, $s[1], 3);

        $u = $this->userWith([$s[1]->id => 3, $s[2]->id => 3, $s[3]->id => 3]);
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $this->assertSame([$pub->id], CareerMatchingResult::pluck('occupation_id')->all());
    }

    public function test_interest_in_an_occupation_raises_score_by_interest_weight(): void
    {
        $s = $this->skills(3);
        $occ = $this->occ('Backend Dev');
        $this->req($occ, $s[1], 3);
        $u = $this->userWith([$s[1]->id => 3, $s[2]->id => 3, $s[3]->id => 3]);
        $this->actingAs($u, 'sanctum');

        $this->postJson('/api/matching/runs')->assertCreated();
        $before = CareerMatchingResult::latest('id')->first();
        $this->assertEquals(80.0, (float) $before->score);
        $this->assertFalse($before->reasons['interest_match']);

        $this->postJson('/api/me/interests', ['occupation_id' => $occ->id])->assertCreated();
        $this->postJson('/api/matching/runs')->assertCreated();
        $after = CareerMatchingResult::latest('id')->first();
        $this->assertEquals(100.0, (float) $after->score);
        $this->assertTrue($after->reasons['interest_match']);
    }

    public function test_interest_without_occupation_does_not_change_score(): void
    {
        $s = $this->skills(3);
        $occ = $this->occ('Backend Dev');
        $this->req($occ, $s[1], 3);
        $u = $this->userWith([$s[1]->id => 3, $s[2]->id => 3, $s[3]->id => 3]);
        $this->actingAs($u, 'sanctum');

        $this->postJson('/api/me/interests', ['category_code' => 'teknologi'])->assertCreated();
        $this->postJson('/api/matching/runs')->assertCreated();

        $this->assertEquals(80.0, (float) CareerMatchingResult::first()->score);
    }

    public function test_other_users_interest_does_not_affect_my_score(): void
    {
        $s = $this->skills(3);
        $occ = $this->occ('Backend Dev');
        $this->req($occ, $s[1], 3);
        $me = $this->userWith([$s[1]->id => 3, $s[2]->id => 3, $s[3]->id => 3]);
        $other = User::factory()->create();
        \App\Models\UserInterest::create(['user_id' => $other->id, 'occupation_id' => $occ->id]);

        $this->actingAs($me, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $this->assertEquals(80.0, (float) CareerMatchingResult::first()->score);
    }

    public function test_label_thresholds_low_medium_high(): void
    {
        $s = $this->skills(3);
        $high = $this->occ('Job High');     // user 4 / target 4 => 1.0 => 80
        $mid = $this->occ('Job Medium');    // user 4 / target 8 => 0.5 => 40 (tepat di batas medium)
        $low = $this->occ('Job Low');       // user 4 / target 16 => 0.25 => 20
        $this->req($high, $s[1], 4);
        $this->req($mid, $s[1], 8);
        $this->req($low, $s[1], 16);

        $u = $this->userWith([$s[1]->id => 4, $s[2]->id => 4, $s[3]->id => 4]);
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $by = CareerMatchingResult::all()->keyBy('occupation_id');
        $this->assertSame('high', $by[$high->id]->relevance_label);
        $this->assertSame('medium', $by[$mid->id]->relevance_label);
        $this->assertSame('low', $by[$low->id]->relevance_label);
    }

    public function test_results_are_sorted_by_score_with_sequential_rank(): void
    {
        $s = $this->skills(3);
        $a = $this->occ('Job A'); // 1.0 => 80
        $b = $this->occ('Job B'); // 0.5 => 40
        $c = $this->occ('Job C'); // 0.25 => 20
        $this->req($c, $s[1], 16);
        $this->req($a, $s[1], 4);
        $this->req($b, $s[1], 8);

        $u = $this->userWith([$s[1]->id => 4, $s[2]->id => 4, $s[3]->id => 4]);
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $rows = CareerMatchingResult::orderBy('rank_order')->get();
        $this->assertSame([$a->id, $b->id, $c->id], $rows->pluck('occupation_id')->all());
        $this->assertSame([1, 2, 3], $rows->pluck('rank_order')->all());
    }

    public function test_required_skill_weighs_double_and_unknown_is_reported_separately(): void
    {
        $s = $this->skills(4);
        $occ = $this->occ('Backend Dev');
        $this->req($occ, $s[1], 4, 'required');      // user 4 => 1.0, bobot 2
        $this->req($occ, $s[2], 4, 'recommended');   // user 0 => 0.0, bobot 1
        $this->req($occ, $s[4], 4, 'required');      // user belum isi => unknown, tidak dihitung

        $u = $this->userWith([$s[1]->id => 4, $s[2]->id => 0, $s[3]->id => 1]);
        $this->actingAs($u, 'sanctum')->postJson('/api/matching/runs')->assertCreated();

        $r = CareerMatchingResult::firstOrFail();
        // skill = (2*1.0 + 1*0.0) / (2 + 1) = 0.6667 => 0.8 * 66.67 = 53.33
        $this->assertEqualsWithDelta(53.33, (float) $r->score, 0.01);
        $this->assertSame('medium', $r->relevance_label);
        $this->assertSame([$s[4]->id], $r->reasons['unknown_skill_ids']);
        $this->assertSame(1, $r->requirement_status['required_unknown']);
    }

    public function test_matching_run_result_visible_only_to_owner_via_api(): void
    {
        $s = $this->skills(3);
        $occ = $this->occ('Backend Dev');
        $this->req($occ, $s[1], 3);
        $a = $this->userWith([$s[1]->id => 3, $s[2]->id => 3, $s[3]->id => 3]);
        $b = User::factory()->create();

        $this->actingAs($a, 'sanctum')->postJson('/api/matching/runs')->assertCreated();
        $this->getJson('/api/matching/runs')->assertOk()->assertJsonPath('meta.total', 1);

        $this->actingAs($b, 'sanctum')->getJson('/api/matching/runs')->assertOk()->assertJsonPath('meta.total', 0);
    }
}
