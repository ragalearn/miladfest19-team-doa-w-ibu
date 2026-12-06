<?php

namespace Tests\Feature\UserProfile;

use App\Models\User;
use App\Models\UserEducation;
use App\Models\UserExperience;
use App\Models\UserProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Guest tidak dapat mengakses profil.
     */
    public function test_guest_cannot_access_profile(): void
    {
        $this->getJson('/api/me/profile')
            ->assertUnauthorized();
    }

    /**
     * Pengguna terautentikasi dapat membaca profil.
     */
    public function test_authenticated_user_can_read_profile(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $user->profile()->create([
            'education_status' => 'S1',
            'field_of_study' => 'Teknik Informatika',
            'age_range' => '21-25',
            'location' => 'Jakarta',
        ]);

        $response = $this->getJson('/api/me/profile');

        $response->assertOk()
            ->assertJsonPath('data.display_name', $user->name)
            ->assertJsonPath('data.education_status', 'S1')
            ->assertJsonPath('data.field_of_study', 'Teknik Informatika')
            ->assertJsonPath('data.age_range', '21-25')
            ->assertJsonPath('data.location', 'Jakarta');
    }

    /**
     * GET profil tanpa row profil mengembalikan null fields dan tidak membuat row.
     */
    public function test_get_profile_without_row_returns_null_fields(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/me/profile');

        $response->assertOk()
            ->assertJsonPath('data.display_name', $user->name)
            ->assertJsonPath('data.education_status', null)
            ->assertJsonPath('data.field_of_study', null)
            ->assertJsonPath('data.age_range', null)
            ->assertJsonPath('data.location', null);

        $this->assertDatabaseCount('user_profiles', 0);
    }

    /**
     * GET profil mengembalikan experiences milik user sendiri.
     */
    public function test_get_profile_returns_own_experiences(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ]);

        $response = $this->getJson('/api/me/profile');

        $response->assertOk()
            ->assertJsonCount(1, 'data.experiences')
            ->assertJsonPath('data.experiences.0.title', 'Software Engineer');
    }

    /**
     * PUT membuat profile baru.
     */
    public function test_put_creates_new_profile(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->putJson('/api/me/profile', [
            'display_name' => 'Budi',
            'education_status' => 'S1',
            'field_of_study' => 'Teknik Informatika',
            'age_range' => '21-25',
            'location' => 'Jakarta',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.display_name', 'Budi')
            ->assertJsonPath('data.education_status', 'S1')
            ->assertJsonPath('data.field_of_study', 'Teknik Informatika');

        $this->assertDatabaseCount('user_profiles', 1);
        $this->assertDatabaseHas('user_profiles', [
            'user_id' => $user->id,
            'education_status' => 'S1',
        ]);
    }

    /**
     * PUT berikutnya memperbarui profile yang sama.
     */
    public function test_put_updates_existing_profile(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'Budi',
            'education_status' => 'S1',
        ])->assertCreated();

        $response = $this->putJson('/api/me/profile', [
            'display_name' => 'Budi Updated',
            'education_status' => 'S2',
            'field_of_study' => 'Sistem Informasi',
            'age_range' => '26-30',
            'location' => 'Bandung',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.display_name', 'Budi Updated')
            ->assertJsonPath('data.education_status', 'S2')
            ->assertJsonPath('data.field_of_study', 'Sistem Informasi')
            ->assertJsonPath('data.age_range', '26-30')
            ->assertJsonPath('data.location', 'Bandung');

        $this->assertDatabaseCount('user_profiles', 1);
    }

    /**
     * `display_name` memperbarui `users.name`.
     */
    public function test_display_name_updates_users_name(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'New Name',
        ])->assertCreated();

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'New Name',
        ]);
    }

    /**
     * Email dan role tidak berubah melalui endpoint profil.
     */
    public function test_email_and_role_unchanged_via_profile(): void
    {
        $user = User::factory()->create([
            'email' => 'original@example.test',
            'role' => 'user',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'Updated',
        ])->assertCreated();

        // Email dan role tidak berubah
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'original@example.test',
            'role' => 'user',
        ]);
    }

    /**
     * Status tidak berubah melalui endpoint profil (hanya admin lewat /api/admin/users/{id}/status).
     */
    public function test_status_unchanged_via_profile(): void
    {
        $user = User::factory()->create([
            'status' => 'active',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'Updated',
        ])->assertCreated();

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'status' => 'active',
        ]);
    }

    /**
     * disabled_at dan disabled_reason tidak dapat diubah melalui endpoint profil.
     */
    public function test_disabled_fields_unchanged_via_profile(): void
    {
        $user = User::factory()->create([
            'disabled_at' => null,
            'disabled_reason' => null,
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'Updated',
            'disabled_at' => '2026-12-05 10:00:00',
            'disabled_reason' => 'coba ubah',
        ])->assertStatus(422);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'disabled_at' => null,
            'disabled_reason' => null,
        ]);
    }

    /**
     * Field nullable dapat disimpan sebagai null.
     */
    public function test_nullable_fields_can_be_null(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->putJson('/api/me/profile', [
            'display_name' => 'Test',
            'education_status' => null,
            'field_of_study' => null,
            'age_range' => null,
            'location' => null,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.education_status', null)
            ->assertJsonPath('data.field_of_study', null)
            ->assertJsonPath('data.age_range', null)
            ->assertJsonPath('data.location', null);
    }

    /**
     * Field yang tidak dikirim mengikuti semantik PUT (diperlakukan sebagai null).
     */
    public function test_missing_fields_treated_as_null_on_put(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Buat profile dengan data
        $this->putJson('/api/me/profile', [
            'display_name' => 'Test',
            'education_status' => 'S1',
            'field_of_study' => 'Teknik',
            'age_range' => '21-25',
            'location' => 'Jakarta',
        ])->assertCreated();

        // Update dengan hanya display_name, field lain harus menjadi null
        $response = $this->putJson('/api/me/profile', [
            'display_name' => 'Updated',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.education_status', null)
            ->assertJsonPath('data.field_of_study', null)
            ->assertJsonPath('data.age_range', null)
            ->assertJsonPath('data.location', null);
    }

    /**
     * `user_id` dan `role` dari request ditolak sebagai field tidak diketahui.
     */
    public function test_user_id_and_role_from_request_rejected(): void
    {
        $user = User::factory()->create([
            'name' => 'Original Name',
            'role' => 'user',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'Test',
            'user_id' => 999999,
            'role' => 'admin',
        ])->assertUnprocessable();

        // Data user tidak berubah
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Original Name',
            'role' => 'user',
        ]);
        $this->assertDatabaseCount('user_profiles', 0);
    }

    /**
     * User berbeda hanya mendapatkan data miliknya.
     */
    public function test_user_only_gets_own_data(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $userA->profile()->create([
            'education_status' => 'S1',
            'location' => 'Jakarta',
        ]);
        $userB->profile()->create([
            'education_status' => 'S2',
            'location' => 'Bandung',
        ]);

        Sanctum::actingAs($userA);

        $response = $this->getJson('/api/me/profile');

        $response->assertOk()
            ->assertJsonPath('data.education_status', 'S1')
            ->assertJsonPath('data.location', 'Jakarta');
    }

    /**
     * GET profil menyertakan educations milik user.
     */
    public function test_get_profile_includes_educations(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Teknik Informatika',
            'institution' => 'Universitas A',
            'qualification' => 'Sarjana',
        ]);

        $response = $this->getJson('/api/me/profile');

        $response->assertOk()
            ->assertJsonCount(1, 'data.educations')
            ->assertJsonPath('data.educations.0.education_level', 'S1')
            ->assertJsonPath('data.educations.0.program_name', 'Teknik Informatika')
            ->assertJsonPath('data.educations.0.institution', 'Universitas A')
            ->assertJsonPath('data.educations.0.qualification', 'Sarjana');
    }

    /**
     * Profil tanpa education menghasilkan educations: [].
     */
    public function test_get_profile_without_educations_returns_empty_array(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/me/profile');

        $response->assertOk()
            ->assertJsonCount(0, 'data.educations');
    }

    /**
     * GET profil hanya mengembalikan educations milik sendiri.
     */
    public function test_get_profile_only_own_educations(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $userB->educations()->create([
            'education_level' => 'S1',
            'program_name' => "User B's program",
        ]);

        Sanctum::actingAs($userA);

        $response = $this->getJson('/api/me/profile');

        $response->assertOk()
            ->assertJsonCount(0, 'data.educations');
    }

    /**
     * Field PROFILE-09 lainnya tetap tersedia dan tidak berubah.
     */
    public function test_profile_aggregate_preserves_profile_09_fields(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $user->profile()->create([
            'education_status' => 'S1',
            'field_of_study' => 'Teknik',
            'age_range' => '21-25',
            'location' => 'Jakarta',
        ]);

        $response = $this->getJson('/api/me/profile');

        $response->assertOk()
            ->assertJsonPath('data.display_name', $user->name)
            ->assertJsonPath('data.education_status', 'S1')
            ->assertJsonPath('data.field_of_study', 'Teknik')
            ->assertJsonPath('data.age_range', '21-25')
            ->assertJsonPath('data.location', 'Jakarta');
    }

    /**
     * PUT dengan user_id ditolak karena field tidak diketahui.
     */
    public function test_put_rejects_unknown_user_id_field(): void
    {
        $user = User::factory()->create([
            'name' => 'Original Name',
        ]);
        Sanctum::actingAs($user);

        $originalName = $user->fresh()->name;

        $this->putJson('/api/me/profile', [
            'display_name' => 'Budi',
            'user_id' => 999999,
        ])->assertUnprocessable();

        // Data user tidak berubah
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => $originalName,
        ]);
        $this->assertDatabaseCount('user_profiles', 0);
    }

    /**
     * PUT dengan role ditolak karena field tidak diketahui.
     */
    public function test_put_rejects_unknown_role_field(): void
    {
        $user = User::factory()->create([
            'name' => 'Original Name',
            'role' => 'user',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'Budi',
            'role' => 'admin',
        ])->assertUnprocessable();

        // Role tidak berubah
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'role' => 'user',
        ]);
        $this->assertDatabaseCount('user_profiles', 0);
    }

    /**
     * PUT dengan email ditolak karena field tidak diketahui.
     */
    public function test_put_rejects_unknown_email_field(): void
    {
        $user = User::factory()->create([
            'name' => 'Original Name',
            'email' => 'original@example.test',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'Budi',
            'email' => 'hacked@example.test',
        ])->assertUnprocessable();

        // Email tidak berubah
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'original@example.test',
        ]);
        $this->assertDatabaseCount('user_profiles', 0);
    }

    /**
     * PUT dengan password ditolak karena field tidak diketahui.
     */
    public function test_put_rejects_unknown_password_field(): void
    {
        $user = User::factory()->create([
            'name' => 'Original Name',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/me/profile', [
            'display_name' => 'Budi',
            'password' => 'secret123',
        ])->assertUnprocessable();

        // Data user tidak berubah
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Original Name',
        ]);
        $this->assertDatabaseCount('user_profiles', 0);
    }
}
