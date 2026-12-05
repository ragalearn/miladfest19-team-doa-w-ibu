<?php

namespace Tests\Feature\UserProfile;

use App\Models\User;
use App\Models\UserEducation;
use App\Models\UserExperience;
use App\Models\UserProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class UserProfileDatabaseTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Migration: tabel user_profiles tersedia.
     */
    public function test_tabel_user_profiles_tersedia(): void
    {
        $this->assertTrue(
            Schema::hasTable('user_profiles')
        );
    }

    /**
     * Migration: tabel user_educations tersedia.
     */
    public function test_tabel_user_educations_tersedia(): void
    {
        $this->assertTrue(
            Schema::hasTable('user_educations')
        );
    }

    /**
     * Migration: tabel user_experiences tersedia.
     */
    public function test_tabel_user_experiences_tersedia(): void
    {
        $this->assertTrue(
            Schema::hasTable('user_experiences')
        );
    }

    /**
     * Migration: kolom utama sesuai rancangan.
     */
    public function test_kolom_utama_sesuai_rancangan(): void
    {
        $this->assertTrue(Schema::hasColumn('user_profiles', 'id'));
        $this->assertTrue(Schema::hasColumn('user_profiles', 'user_id'));
        $this->assertTrue(Schema::hasColumn('user_profiles', 'education_status'));
        $this->assertTrue(Schema::hasColumn('user_profiles', 'field_of_study'));
        $this->assertTrue(Schema::hasColumn('user_profiles', 'age_range'));
        $this->assertTrue(Schema::hasColumn('user_profiles', 'location'));
        $this->assertTrue(Schema::hasColumn('user_profiles', 'created_at'));
        $this->assertTrue(Schema::hasColumn('user_profiles', 'updated_at'));

        $this->assertTrue(Schema::hasColumn('user_educations', 'id'));
        $this->assertTrue(Schema::hasColumn('user_educations', 'user_id'));
        $this->assertTrue(Schema::hasColumn('user_educations', 'education_level'));
        $this->assertTrue(Schema::hasColumn('user_educations', 'program_name'));
        $this->assertTrue(Schema::hasColumn('user_educations', 'institution'));
        $this->assertTrue(Schema::hasColumn('user_educations', 'qualification'));
        $this->assertTrue(Schema::hasColumn('user_educations', 'created_at'));
        $this->assertTrue(Schema::hasColumn('user_educations', 'updated_at'));

        $this->assertTrue(Schema::hasColumn('user_experiences', 'id'));
        $this->assertTrue(Schema::hasColumn('user_experiences', 'user_id'));
        $this->assertTrue(Schema::hasColumn('user_experiences', 'experience_type'));
        $this->assertTrue(Schema::hasColumn('user_experiences', 'title'));
        $this->assertTrue(Schema::hasColumn('user_experiences', 'description'));
        $this->assertTrue(Schema::hasColumn('user_experiences', 'started_at'));
        $this->assertTrue(Schema::hasColumn('user_experiences', 'ended_at'));
        $this->assertTrue(Schema::hasColumn('user_experiences', 'created_at'));
        $this->assertTrue(Schema::hasColumn('user_experiences', 'updated_at'));
    }

    /**
     * Migration: unique constraint user_profiles.user_id tersedia.
     */
    public function test_unique_constraint_user_profiles_user_id(): void
    {
        $user = User::factory()->create();

        $user->profile()->create([
            'education_status' => 'S1',
            'field_of_study' => 'Teknik Informatika',
            'age_range' => '21-25',
            'location' => 'Jakarta',
        ]);

        $this->expectException(\Illuminate\Database\QueryException::class);

        $user->profile()->create([
            'education_status' => 'S2',
        ]);
    }

    /**
     * Migration: foreign key tersedia sesuai rancangan.
     */
    public function test_foreign_key_tersedia_sesuai_rancangan(): void
    {
        $user = User::factory()->create();

        $profile = $user->profile()->create([
            'education_status' => 'S1',
        ]);

        $this->assertSame($user->id, $profile->user_id);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Teknik Informatika',
        ]);

        $this->assertSame($user->id, $education->user_id);

        $experience = $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ]);

        $this->assertSame($user->id, $experience->user_id);
    }

    /**
     * Relationship: User dapat membuat satu profile.
     */
    public function test_user_can_create_one_profile(): void
    {
        $user = User::factory()->create();

        $profile = $user->profile()->create([
            'education_status' => 'S1',
        ]);

        $this->assertInstanceOf(UserProfile::class, $profile);
        $this->assertSame($user->id, $profile->user_id);
        $this->assertSame($profile->id, $user->profile->id);
    }

    /**
     * Relationship: User dapat mempunyai banyak education.
     */
    public function test_user_can_have_many_educations(): void
    {
        $user = User::factory()->create();

        $edu1 = $user->educations()->create([
            'education_level' => 'S1',
            'institution' => 'Universitas A',
        ]);

        $edu2 = $user->educations()->create([
            'education_level' => 'S2',
            'institution' => 'Universitas B',
        ]);

        $this->assertCount(2, $user->educations);
        $this->assertSame($edu1->id, $user->educations->first()->id);
        $this->assertSame($edu2->id, $user->educations->last()->id);
    }

    /**
     * Relationship: User dapat mempunyai banyak experience.
     */
    public function test_user_can_have_many_experiences(): void
    {
        $user = User::factory()->create();

        $exp1 = $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ]);

        $exp2 = $user->experiences()->create([
            'experience_type' => 'internship',
            'title' => 'Junior Developer',
        ]);

        $this->assertCount(2, $user->experiences);
        $this->assertSame($exp1->id, $user->experiences->first()->id);
        $this->assertSame($exp2->id, $user->experiences->last()->id);
    }

    /**
     * Relationship: Profile dapat mengetahui pemiliknya.
     */
    public function test_profile_can_know_owner(): void
    {
        $user = User::factory()->create();

        $profile = $user->profile()->create([
            'education_status' => 'S1',
        ]);

        $this->assertSame($user->id, $profile->user->id);
        $this->assertInstanceOf(User::class, $profile->user);
    }

    /**
     * Relationship: Education dapat mengetahui pemiliknya.
     */
    public function test_education_can_know_owner(): void
    {
        $user = User::factory()->create();

        $education = $user->educations()->create([
            'education_level' => 'S1',
        ]);

        $this->assertSame($user->id, $education->user->id);
        $this->assertInstanceOf(User::class, $education->user);
    }

    /**
     * Relationship: Experience dapat mengetahui pemiliknya.
     */
    public function test_experience_can_know_owner(): void
    {
        $user = User::factory()->create();

        $experience = $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ]);

        $this->assertSame($user->id, $experience->user->id);
        $this->assertInstanceOf(User::class, $experience->user);
    }

    /**
     * Data integrity: dua profile untuk user yang sama ditolak oleh unique constraint.
     */
    public function test_duplicate_profile_for_same_user_is_rejected(): void
    {
        $user = User::factory()->create();

        $user->profile()->create([
            'education_status' => 'S1',
        ]);

        $this->expectException(\Illuminate\Database\QueryException::class);

        $user->profile()->create([
            'education_status' => 'S2',
        ]);
    }

    /**
     * Data integrity: user dapat mempunyai lebih dari satu education.
     */
    public function test_user_can_have_more_than_one_education(): void
    {
        $user = User::factory()->create();

        $user->educations()->create([
            'education_level' => 'S1',
        ]);

        $user->educations()->create([
            'education_level' => 'S2',
        ]);

        $this->assertCount(2, $user->educations);
        $this->assertDatabaseCount('user_educations', 2);
    }

    /**
     * Data integrity: user dapat mempunyai lebih dari satu experience.
     */
    public function test_user_can_have_more_than_one_experience(): void
    {
        $user = User::factory()->create();

        $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ]);

        $user->experiences()->create([
            'experience_type' => 'internship',
            'title' => 'Junior Developer',
        ]);

        $this->assertCount(2, $user->experiences);
        $this->assertDatabaseCount('user_experiences', 2);
    }

    /**
     * Data integrity: user_id dibuat melalui relasi, bukan mass assignment dari input client.
     */
    public function test_user_id_set_via_relation_not_mass_assignment(): void
    {
        $user = User::factory()->create();

        $profile = $user->profile()->create([
            'education_status' => 'S1',
        ]);

        $this->assertSame($user->id, $profile->fresh()->user_id);
        $this->assertTrue($user->profile->is($profile));

        // user_id tidak boleh diisi melalui mass assignment dari input client.
        $this->assertNotContains('user_id', $profile->getFillable());
    }

    /**
     * Data integrity: kolom yang tidak termasuk scope tidak muncul dalam tabel.
     */
    public function test_columns_out_of_scope_do_not_exist(): void
    {
        $this->assertFalse(Schema::hasColumn('user_profiles', 'display_name'));
        $this->assertFalse(Schema::hasColumn('user_educations', 'education_program_id'));
        $this->assertFalse(Schema::hasColumn('user_experiences', 'organization'));
    }

    /**
     * Foreign Key: invalid user_id ditolak oleh database pada user_profiles.
     */
    public function test_foreign_key_invalid_user_rejected_profiles(): void
    {
        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_profiles')->insert([
            'user_id' => 999999,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Foreign Key: invalid user_id ditolak oleh database pada user_educations.
     */
    public function test_foreign_key_invalid_user_rejected_educations(): void
    {
        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_educations')->insert([
            'user_id' => 999999,
            'education_level' => 'S1',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Foreign Key: invalid user_id ditolak oleh database pada user_experiences.
     */
    public function test_foreign_key_invalid_user_rejected_experiences(): void
    {
        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_experiences')->insert([
            'user_id' => 999999,
            'experience_type' => 'work',
            'title' => 'Test',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Cascade Delete: penghapusan user secara fisik menghasilkan cascade delete user_profiles.
     */
    public function test_cascade_delete_user_profile(): void
    {
        $user = User::factory()->create();
        $user->profile()->create(['education_status' => 'S1']);

        $this->assertDatabaseCount('user_profiles', 1);

        DB::table('users')->where('id', $user->id)->delete();

        $this->assertDatabaseCount('user_profiles', 0);
    }

    /**
     * Cascade Delete: penghapusan user secara fisik menghasilkan cascade delete user_educations.
     */
    public function test_cascade_delete_user_educations(): void
    {
        $user = User::factory()->create();
        $user->educations()->create(['education_level' => 'S1']);
        $user->educations()->create(['education_level' => 'S2']);

        $this->assertDatabaseCount('user_educations', 2);

        DB::table('users')->where('id', $user->id)->delete();

        $this->assertDatabaseCount('user_educations', 0);
    }

    /**
     * Cascade Delete: penghapusan user secara fisik menghasilkan cascade delete user_experiences.
     */
    public function test_cascade_delete_user_experiences(): void
    {
        $user = User::factory()->create();
        $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ]);
        $user->experiences()->create([
            'experience_type' => 'internship',
            'title' => 'Junior Developer',
        ]);

        $this->assertDatabaseCount('user_experiences', 2);

        DB::table('users')->where('id', $user->id)->delete();

        $this->assertDatabaseCount('user_experiences', 0);
    }

    /**
     * NOT NULL: user_profiles.user_id menolak NULL.
     */
    public function test_not_null_rejects_user_profiles_user_id(): void
    {
        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_profiles')->insert([
            'user_id' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * NOT NULL: user_educations.user_id menolak NULL.
     */
    public function test_not_null_rejects_user_educations_user_id(): void
    {
        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_educations')->insert([
            'user_id' => null,
            'education_level' => 'S1',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * NOT NULL: user_educations.education_level menolak NULL.
     */
    public function test_not_null_rejects_user_educations_education_level(): void
    {
        $user = User::factory()->create();

        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_educations')->insert([
            'user_id' => $user->id,
            'education_level' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * NOT NULL: user_experiences.user_id menolak NULL.
     */
    public function test_not_null_rejects_user_experiences_user_id(): void
    {
        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_experiences')->insert([
            'user_id' => null,
            'experience_type' => 'work',
            'title' => 'Test',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * NOT NULL: user_experiences.experience_type menolak NULL.
     */
    public function test_not_null_rejects_user_experiences_experience_type(): void
    {
        $user = User::factory()->create();

        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_experiences')->insert([
            'user_id' => $user->id,
            'experience_type' => null,
            'title' => 'Test',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * NOT NULL: user_experiences.title menolak NULL.
     */
    public function test_not_null_rejects_user_experiences_title(): void
    {
        $user = User::factory()->create();

        $this->expectException(\Illuminate\Database\QueryException::class);

        DB::table('user_experiences')->insert([
            'user_id' => $user->id,
            'experience_type' => 'work',
            'title' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Nullable: user_profiles menerima kolom nullable sebagai NULL.
     */
    public function test_nullable_accepts_null_user_profiles(): void
    {
        $user = User::factory()->create();

        $profile = DB::table('user_profiles')->insertGetId([
            'user_id' => $user->id,
            'education_status' => null,
            'field_of_study' => null,
            'age_range' => null,
            'location' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->assertNotNull($profile);
        $this->assertDatabaseHas('user_profiles', ['id' => $profile, 'user_id' => $user->id]);
    }

    /**
     * Nullable: user_educations menerima kolom nullable sebagai NULL.
     */
    public function test_nullable_accepts_null_user_educations(): void
    {
        $user = User::factory()->create();

        $edu = DB::table('user_educations')->insertGetId([
            'user_id' => $user->id,
            'education_level' => 'S1',
            'program_name' => null,
            'institution' => null,
            'qualification' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->assertNotNull($edu);
        $this->assertDatabaseHas('user_educations', ['id' => $edu, 'user_id' => $user->id]);
    }

    /**
     * Nullable: user_experiences menerima kolom nullable sebagai NULL.
     */
    public function test_nullable_accepts_null_user_experiences(): void
    {
        $user = User::factory()->create();

        $exp = DB::table('user_experiences')->insertGetId([
            'user_id' => $user->id,
            'experience_type' => 'work',
            'title' => 'Test',
            'description' => null,
            'started_at' => null,
            'ended_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->assertNotNull($exp);
        $this->assertDatabaseHas('user_experiences', ['id' => $exp, 'user_id' => $user->id]);
    }
}
