<?php

namespace Tests\Feature;

use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\Skill;
use App\Models\User;
use App\Models\UserEducation;
use App\Models\UserExperience;
use App\Models\UserInterest;
use App\Models\UserSkill;
use App\Models\UserWorkPreference;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** BE02-06 | CRUD profil (educations, experiences, interests), ownership, dan preferensi kerja. */
class Be02ProfileCrudTest extends TestCase
{
    use RefreshDatabase;

    /** Payload valid per resource: [create, update, model class, field judul untuk assert]. */
    private function spec(): array
    {
        return [
            'educations' => [
                ['education_level' => 'S1', 'program_name' => 'Informatika', 'institution' => 'Univ A', 'qualification' => 'Sarjana'],
                ['education_level' => 'S2', 'program_name' => 'Ilmu Komputer', 'institution' => 'Univ B', 'qualification' => 'Magister'],
                UserEducation::class, 'education_level',
            ],
            'experiences' => [
                ['experience_type' => 'project', 'title' => 'Proyek API', 'description' => 'Laravel', 'started_at' => '2026-01-01', 'ended_at' => '2026-03-01'],
                ['experience_type' => 'internship', 'title' => 'Magang Backend', 'description' => 'Tiga bulan', 'started_at' => '2026-04-01', 'ended_at' => '2026-07-01'],
                UserExperience::class, 'title',
            ],
            'interests' => [
                ['category_code' => 'teknologi', 'notes' => 'Suka backend'],
                ['category_code' => 'data', 'notes' => 'Minat berubah'],
                UserInterest::class, 'category_code',
            ],
        ];
    }

    public function test_crud_flow_for_each_resource(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u, 'sanctum');

        foreach ($this->spec() as $res => [$create, $update, $model, $field]) {
            $id = $this->postJson("/api/me/{$res}", $create)
                ->assertCreated()
                ->assertJsonPath("data.{$field}", $create[$field])
                ->json('data.id');

            $this->assertSame($u->id, $model::findOrFail($id)->user_id, "{$res}: user_id harus dari token, bukan dari body");

            $this->getJson("/api/me/{$res}")->assertOk()->assertJsonCount(1, 'data');

            $this->putJson("/api/me/{$res}/{$id}", $update)
                ->assertOk()
                ->assertJsonPath("data.{$field}", $update[$field]);

            $this->deleteJson("/api/me/{$res}/{$id}")->assertOk();
            $this->assertNull($model::find($id), "{$res}: harus terhapus");
            $this->getJson("/api/me/{$res}")->assertOk()->assertJsonCount(0, 'data');
        }
    }

    public function test_user_id_in_body_is_ignored(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();

        // user_id di body ditolak (FailOnUnknownFields) — ownership hanya dari auth principal
        $this->actingAs($a, 'sanctum')
            ->postJson('/api/me/educations', ['education_level' => 'S1', 'user_id' => $b->id])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['user_id']]);

        // Tanpa user_id di body: data tetap dimiliki oleh user yang login
        $this->actingAs($a, 'sanctum')
            ->postJson('/api/me/educations', ['education_level' => 'S1'])
            ->assertCreated();

        $this->assertSame(1, UserEducation::where('user_id', $a->id)->count());
        $this->assertSame(0, UserEducation::where('user_id', $b->id)->count());
    }

    public function test_list_only_returns_own_rows(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        foreach ($this->spec() as $res => [$create, , $model]) {
            $model::create($create + ['user_id' => $a->id]);
            $model::create($create + ['user_id' => $b->id]);
            $model::create($create + ['user_id' => $b->id]);

            $this->actingAs($a, 'sanctum')->getJson("/api/me/{$res}")->assertOk()->assertJsonCount(1, 'data');
            $this->actingAs($b, 'sanctum')->getJson("/api/me/{$res}")->assertOk()->assertJsonCount(2, 'data');
        }
    }

    public function test_user_cannot_update_or_delete_other_users_rows(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();

        foreach ($this->spec() as $res => [$create, $update, $model, $field]) {
            $row = $model::create($create + ['user_id' => $a->id]);

            $this->actingAs($b, 'sanctum')->putJson("/api/me/{$res}/{$row->id}", $update)->assertNotFound();
            $this->actingAs($b, 'sanctum')->deleteJson("/api/me/{$res}/{$row->id}")->assertNotFound();

            $fresh = $model::find($row->id);
            $this->assertNotNull($fresh, "{$res}: data milik A tidak boleh terhapus oleh B");
            $this->assertSame($create[$field], $fresh->{$field}, "{$res}: data milik A tidak boleh berubah oleh B");
        }
    }

    public function test_update_and_delete_of_missing_row_returns_404(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');

        foreach ($this->spec() as $res => [$create, $update]) {
            $this->putJson("/api/me/{$res}/999999", $update)->assertNotFound();
            $this->deleteJson("/api/me/{$res}/999999")->assertNotFound();
        }
    }

    public function test_validation_rules(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u, 'sanctum');

        // educations: education_level wajib
        $this->postJson('/api/me/educations', [])->assertStatus(422);
        $this->postJson('/api/me/educations', ['education_level' => str_repeat('x', 101)])->assertStatus(422);

        // experiences: experience_type & title wajib, experience_type max 30 karakter,
        // ended_at >= started_at
        $this->postJson('/api/me/experiences', ['title' => 'Tanpa type'])->assertStatus(422);
        $this->postJson('/api/me/experiences', ['experience_type' => str_repeat('x', 31), 'title' => 'Type terlalu panjang'])->assertStatus(422);
        $this->postJson('/api/me/experiences', ['experience_type' => 'job'])->assertStatus(422);
        $this->postJson('/api/me/experiences', [
            'experience_type' => 'job', 'title' => 'Tanggal terbalik', 'started_at' => '2026-05-01', 'ended_at' => '2026-01-01',
        ])->assertStatus(422);
        foreach (['job', 'internship', 'project', 'practice', 'organization'] as $type) {
            $this->postJson('/api/me/experiences', ['experience_type' => $type, 'title' => "Tipe {$type}"])->assertCreated();
        }

        // interests: occupation_id harus ada
        $this->postJson('/api/me/interests', ['occupation_id' => 999999])->assertStatus(422);

        // tidak ada satu pun yang tersimpan dari request invalid
        $this->assertSame(0, UserEducation::count());
        $this->assertSame(5, UserExperience::count());
        $this->assertSame(0, UserInterest::count());
    }

    public function test_interest_can_reference_an_occupation(): void
    {
        $u = User::factory()->create();
        $category = OccupationCategory::create([
            'code' => 'cat-interest',
            'name' => 'Category Interest',
            'publication_status' => 'published',
        ]);
        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-interest',
            'name' => 'Subcategory Interest',
            'publication_status' => 'published',
        ]);
        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'grp-interest',
            'name' => 'Group Interest',
            'publication_status' => 'published',
        ]);
        $occ = Occupation::create([
            'group_id' => $group->id,
            'code' => 'data-analyst',
            'name' => 'Data Analyst',
            'slug' => 'data-analyst',
            'publication_status' => 'published',
        ]);

        $this->actingAs($u, 'sanctum')
            ->postJson('/api/me/interests', ['occupation_id' => $occ->id, 'notes' => 'Tertarik'])
            ->assertCreated()
            ->assertJsonPath('data.occupation_id', $occ->id);
    }

    public function test_unknown_resource_and_guest_are_rejected(): void
    {
        $this->getJson('/api/me/educations')->assertUnauthorized();
        $this->postJson('/api/me/experiences', ['experience_type' => 'job', 'title' => 'x'])->assertUnauthorized();
        $this->putJson('/api/me/work-preferences', ['preferences' => ['remote']])->assertUnauthorized();

        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/me/hobbies')->assertNotFound();
    }

    public function test_profile_show_returns_only_own_data(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        UserEducation::create(['user_id' => $a->id, 'education_level' => 'S1']);
        UserEducation::create(['user_id' => $b->id, 'education_level' => 'D3']);
        UserWorkPreference::create(['user_id' => $a->id, 'preference_code' => 'remote']);
        UserWorkPreference::create(['user_id' => $b->id, 'preference_code' => 'onsite']);

        $res = $this->actingAs($a, 'sanctum')->getJson('/api/me/profile')->assertOk();
        $res->assertJsonCount(1, 'data.educations');
        $res->assertJsonPath('data.educations.0.education_level', 'S1');
    }

    public function test_profile_upsert_updates_same_row_and_validates(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u, 'sanctum');

        $this->putJson('/api/me/profile', ['display_name' => 'Demo User', 'field_of_study' => 'Informatika', 'location' => 'Pekanbaru'])->assertSuccessful();
        $this->putJson('/api/me/profile', ['display_name' => 'Demo User', 'field_of_study' => 'Sistem Informasi'])->assertOk();

        $this->assertSame(1, \App\Models\UserProfile::where('user_id', $u->id)->count());
        $this->assertSame('Sistem Informasi', \App\Models\UserProfile::where('user_id', $u->id)->value('field_of_study'));

        $this->putJson('/api/me/profile', ['age_range' => str_repeat('9', 21)])->assertStatus(422);
    }

    // ---------- Preferensi kerja ----------

    public function test_work_preferences_replace_whole_set_and_deduplicate(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u, 'sanctum');

        $this->putJson('/api/me/work-preferences', ['preferences' => ['remote', 'onsite']])->assertOk();
        $this->putJson('/api/me/work-preferences', ['preferences' => ['hybrid', 'hybrid', 'full_time']])->assertOk();

        $codes = UserWorkPreference::where('user_id', $u->id)->pluck('preference_code')->sort()->values()->all();
        $this->assertSame(['full_time', 'hybrid'], $codes, 'set lama diganti total dan duplikat dibuang');
    }

    public function test_work_preferences_accepts_unknown_code(): void
    {
        $u = User::factory()->create();

        $this->actingAs($u, 'sanctum')
            ->putJson('/api/me/work-preferences', ['preferences' => ['unknown']])
            ->assertOk();

        $this->assertSame(['unknown'], UserWorkPreference::where('user_id', $u->id)->pluck('preference_code')->all());
    }

    public function test_work_preferences_do_not_touch_other_users(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        UserWorkPreference::create(['user_id' => $b->id, 'preference_code' => 'onsite']);

        $this->actingAs($a, 'sanctum')->putJson('/api/me/work-preferences', ['preferences' => ['remote']])->assertOk();

        $this->assertSame(['onsite'], UserWorkPreference::where('user_id', $b->id)->pluck('preference_code')->all());
    }

    public function test_work_preferences_validation(): void
    {
        $u = User::factory()->create();
        UserWorkPreference::create(['user_id' => $u->id, 'preference_code' => 'remote']);
        $this->actingAs($u, 'sanctum');

        $this->putJson('/api/me/work-preferences', [])->assertStatus(422);
        $this->putJson('/api/me/work-preferences', ['preferences' => 'remote'])->assertStatus(422);
        $this->putJson('/api/me/work-preferences', ['preferences' => [str_repeat('x', 51)]])->assertStatus(422);
        $this->putJson('/api/me/work-preferences', ['preferences' => [123]])->assertStatus(422);
        $this->putJson('/api/me/work-preferences', ['preferences' => array_map(fn ($i) => "p{$i}", range(1, 31))])->assertStatus(422);

        // request invalid tidak boleh menghapus data lama
        $this->assertSame(['remote'], UserWorkPreference::where('user_id', $u->id)->pluck('preference_code')->all());
    }

    // ---------- Skill (ownership & unknown vs 0) ----------

    public function test_delete_skill_only_affects_own_row(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $sk = Skill::create(['name' => 'Laravel']);
        UserSkill::create(['user_id' => $a->id, 'skill_id' => $sk->id, 'current_level' => 3]);
        UserSkill::create(['user_id' => $b->id, 'skill_id' => $sk->id, 'current_level' => 4]);

        $this->actingAs($a, 'sanctum')->deleteJson("/api/me/skills/{$sk->id}")->assertOk();

        $this->assertSame(0, UserSkill::where('user_id', $a->id)->count());
        $this->assertSame(1, UserSkill::where('user_id', $b->id)->count(), 'skill milik B tidak boleh ikut terhapus');
    }

    public function test_sync_skills_is_upsert_and_keeps_zero_distinct_from_null(): void
    {
        $u = User::factory()->create();
        $s1 = Skill::create(['name' => 'SQL']);
        $s2 = Skill::create(['name' => 'Git']);
        $this->actingAs($u, 'sanctum');

        $this->putJson('/api/me/skills', ['skills' => [
            ['skill_id' => $s1->id, 'current_level' => 0],
            ['skill_id' => $s2->id, 'current_level' => null],
        ]])->assertOk();
        $this->putJson('/api/me/skills', ['skills' => [['skill_id' => $s1->id, 'current_level' => 0]]])->assertOk();

        $this->assertSame(2, UserSkill::where('user_id', $u->id)->count(), 'upsert, bukan duplikat');
        $this->assertSame(0, UserSkill::where('skill_id', $s1->id)->first()->current_level, '0 tetap 0 (bukan null)');
        $this->assertNull(UserSkill::where('skill_id', $s2->id)->first()->current_level, 'null tetap null (bukan 0)');
    }

    public function test_sync_skills_validation(): void
    {
        $u = User::factory()->create();
        $sk = Skill::create(['name' => 'Docker']);
        $this->actingAs($u, 'sanctum');

        $this->putJson('/api/me/skills', [])->assertStatus(422);
        $this->putJson('/api/me/skills', ['skills' => [['skill_id' => 999999, 'current_level' => 2]]])->assertStatus(422);
        $this->putJson('/api/me/skills', ['skills' => [['skill_id' => $sk->id, 'current_level' => -1]]])->assertStatus(422);
        $this->putJson('/api/me/skills', ['skills' => [['skill_id' => $sk->id, 'current_level' => 'tinggi']]])->assertStatus(422);
        $this->assertSame(0, UserSkill::count());
    }
}
