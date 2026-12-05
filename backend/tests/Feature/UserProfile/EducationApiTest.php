<?php

namespace Tests\Feature\UserProfile;

use App\Models\User;
use App\Models\UserEducation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EducationApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Guest tidak dapat mengakses education endpoints.
     */
    public function test_guest_cannot_access_educations(): void
    {
        $this->getJson('/api/me/educations')->assertUnauthorized();
        $this->postJson('/api/me/educations', [])->assertUnauthorized();
        $this->putJson('/api/me/educations/1', [])->assertUnauthorized();
        $this->deleteJson('/api/me/educations/1')->assertUnauthorized();
    }

    /**
     * GET mengembalikan hanya educations milik user login.
     */
    public function test_get_returns_only_own_educations(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $userA->educations()->create([
            'education_level' => 'S1',
            'institution' => 'Universitas A',
        ]);
        $userB->educations()->create([
            'education_level' => 'S2',
            'institution' => 'Universitas B',
        ]);

        Sanctum::actingAs($userA);

        $response = $this->getJson('/api/me/educations');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.institution', 'Universitas A');
    }

    /**
     * GET tanpa record menghasilkan array kosong.
     */
    public function test_get_without_record_returns_empty_array(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/me/educations');

        $response->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 15)
            ->assertJsonPath('meta.total', 0)
            ->assertJsonPath('meta.last_page', 1);
    }

    /**
     * GET metadata pagination benar.
     */
    public function test_get_pagination_metadata(): void
    {
        $user = User::factory()->create();

        for ($i = 1; $i <= 5; $i++) {
            $user->educations()->create([
                'education_level' => 'S1',
                'program_name' => 'Program ' . $i,
            ]);
        }

        Sanctum::actingAs($user);

        $response = $this->getJson('/api/me/educations?per_page=2');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.total', 5)
            ->assertJsonPath('meta.last_page', 3);
    }

    /**
     * page kurang dari 1 ditolak.
     */
    public function test_get_page_less_than_one_rejected(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/me/educations?page=0')
            ->assertUnprocessable();
    }

    /**
     * per_page kurang dari 1 ditolak.
     */
    public function test_get_per_page_less_than_one_rejected(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/me/educations?per_page=0')
            ->assertUnprocessable();
    }

    /**
     * per_page lebih dari 100 ditolak.
     */
    public function test_get_per_page_more_than_100_rejected(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/me/educations?per_page=101')
            ->assertUnprocessable();
    }

    /**
     * Pagination menggunakan ordering deterministik (terbaru terlebih dahulu).
     */
    public function test_get_pagination_ordering_deterministic(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Pertama',
        ]);
        $user->educations()->create([
            'education_level' => 'S2',
            'program_name' => 'Kedua',
        ]);

        $response = $this->getJson('/api/me/educations');

        $response->assertOk()
            ->assertJsonPath('data.0.program_name', 'Kedua')
            ->assertJsonPath('data.1.program_name', 'Pertama');
    }

    /**
     * POST membuat pendidikan berhasil dengan HTTP 201.
     */
    public function test_post_creates_education(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'program_name' => 'Teknik Informatika',
            'institution' => 'Universitas A',
            'qualification' => 'Sarjana',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.education_level', 'S1')
            ->assertJsonPath('data.program_name', 'Teknik Informatika')
            ->assertJsonPath('data.institution', 'Universitas A')
            ->assertJsonPath('data.qualification', 'Sarjana');

        $this->assertDatabaseCount('user_educations', 1);
    }

    /**
     * education_level wajib diisi.
     */
    public function test_post_education_level_required(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'program_name' => 'Test',
        ])->assertUnprocessable();
    }

    /**
     * Field nullable dapat tidak dikirim.
     */
    public function test_post_nullable_fields_can_be_omitted(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.program_name', null)
            ->assertJsonPath('data.institution', null)
            ->assertJsonPath('data.qualification', null);
    }

    /**
     * Field nullable menerima NULL.
     */
    public function test_post_nullable_fields_accept_null(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'program_name' => null,
            'institution' => null,
            'qualification' => null,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.program_name', null)
            ->assertJsonPath('data.institution', null)
            ->assertJsonPath('data.qualification', null);
    }

    /**
     * Maximum length setiap field divalidasi.
     */
    public function test_post_max_length_validated(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'education_level' => str_repeat('a', 101),
            'program_name' => 'Test',
        ])->assertUnprocessable();

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'program_name' => str_repeat('b', 151),
        ])->assertUnprocessable();

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'institution' => str_repeat('c', 151),
        ])->assertUnprocessable();

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'qualification' => str_repeat('d', 151),
        ])->assertUnprocessable();
    }

    /**
     * user_id otomatis berasal dari authenticated principal.
     */
    public function test_post_user_id_from_authenticated_user(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'program_name' => 'Test',
        ]);

        $this->assertDatabaseHas('user_educations', [
            'user_id' => $user->id,
            'education_level' => 'S1',
            'program_name' => 'Test',
        ]);
    }

    /**
     * user_id dari request ditolak dengan 422.
     */
    public function test_post_rejects_user_id(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'user_id' => 999999,
        ])->assertUnprocessable();

        $this->assertDatabaseCount('user_educations', 0);
    }

    /**
     * role ditolak dengan 422.
     */
    public function test_post_rejects_role(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'role' => 'admin',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('user_educations', 0);
    }

    /**
     * email ditolak dengan 422.
     */
    public function test_post_rejects_email(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'email' => 'hacked@example.test',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('user_educations', 0);
    }

    /**
     * password ditolak dengan 422.
     */
    public function test_post_rejects_password(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'password' => 'secret123',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('user_educations', 0);
    }

    /**
     * education_program_id ditolak dengan 422.
     */
    public function test_post_rejects_education_program_id(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'education_program_id' => 1,
        ])->assertUnprocessable();

        $this->assertDatabaseCount('user_educations', 0);
    }

    /**
     * Unknown fields lainnya ditolak dengan 422.
     */
    public function test_post_rejects_unknown_fields(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/educations', [
            'education_level' => 'S1',
            'unknown_field' => 'should be rejected',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('user_educations', 0);
    }

    /**
     * PUT memperbarui pendidikan sendiri berhasil.
     */
    public function test_put_updates_own_education(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Old Program',
        ]);

        $response = $this->putJson("/api/me/educations/{$education->id}", [
            'education_level' => 'S2',
            'program_name' => 'New Program',
            'institution' => 'New Institution',
            'qualification' => 'New Qualification',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.education_level', 'S2')
            ->assertJsonPath('data.program_name', 'New Program')
            ->assertJsonPath('data.institution', 'New Institution')
            ->assertJsonPath('data.qualification', 'New Qualification');

        $this->assertDatabaseHas('user_educations', [
            'id' => $education->id,
            'education_level' => 'S2',
            'program_name' => 'New Program',
        ]);
    }

    /**
     * PUT education_level wajib.
     */
    public function test_put_education_level_required(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
        ]);

        $this->putJson("/api/me/educations/{$education->id}", [
            'program_name' => 'Test',
        ])->assertUnprocessable();
    }

    /**
     * PUT field nullable yang tidak dikirim menjadi NULL.
     */
    public function test_put_nullable_fields_become_null(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Old Program',
            'institution' => 'Old Institution',
            'qualification' => 'Old Qualification',
        ]);

        $response = $this->putJson("/api/me/educations/{$education->id}", [
            'education_level' => 'S2',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.program_name', null)
            ->assertJsonPath('data.institution', null)
            ->assertJsonPath('data.qualification', null);
    }

    /**
     * PUT explicit NULL diterima.
     */
    public function test_put_explicit_null_accepted(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Old Program',
        ]);

        $response = $this->putJson("/api/me/educations/{$education->id}", [
            'education_level' => 'S2',
            'program_name' => null,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.program_name', null);
    }

    /**
     * PUT ownership tidak berubah.
     */
    public function test_put_ownership_unchanged(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Test',
        ]);

        $this->putJson("/api/me/educations/{$education->id}", [
            'education_level' => 'S2',
            'program_name' => 'New Program',
        ])->assertOk();

        $this->assertDatabaseHas('user_educations', [
            'id' => $education->id,
            'user_id' => $user->id,
        ]);
    }

    /**
     * PUT ID pengguna lain menghasilkan 404.
     */
    public function test_put_other_users_education_returns_404(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $education = $userB->educations()->create([
            'education_level' => 'S1',
            'program_name' => "User B's education",
        ]);

        Sanctum::actingAs($userA);

        $this->putJson("/api/me/educations/{$education->id}", [
            'education_level' => 'S2',
            'program_name' => 'Hacked',
        ])->assertNotFound();
    }

    /**
     * PUT user_id dari request ditolak dengan 422.
     */
    public function test_put_rejects_user_id(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Test',
        ]);

        $this->putJson("/api/me/educations/{$education->id}", [
            'education_level' => 'S2',
            'user_id' => 999999,
        ])->assertUnprocessable();

        $this->assertDatabaseHas('user_educations', [
            'id' => $education->id,
            'education_level' => 'S1',
        ]);
    }

    /**
     * PUT unknown fields ditolak dengan 422.
     */
    public function test_put_rejects_unknown_fields(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'Test',
        ]);

        $this->putJson("/api/me/educations/{$education->id}", [
            'education_level' => 'S2',
            'unknown_field' => 'rejected',
        ])->assertUnprocessable();

        $this->assertDatabaseHas('user_educations', [
            'id' => $education->id,
            'education_level' => 'S1',
        ]);
    }

    /**
     * DELETE menghapus pendidikan sendiri berhasil.
     */
    public function test_delete_removes_own_education(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'To be deleted',
        ]);

        $this->assertDatabaseCount('user_educations', 1);

        $this->deleteJson("/api/me/educations/{$education->id}")
            ->assertOk();

        $this->assertDatabaseCount('user_educations', 0);
    }

    /**
     * DELETE record benar-benar terhapus dari database.
     */
    public function test_delete_record_removed_from_database(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $education = $user->educations()->create([
            'education_level' => 'S1',
            'program_name' => 'To be deleted',
        ]);

        $this->deleteJson("/api/me/educations/{$education->id}");

        $this->assertDatabaseMissing('user_educations', [
            'id' => $education->id,
        ]);
    }

    /**
     * DELETE ID pengguna lain menghasilkan 404.
     */
    public function test_delete_other_users_education_returns_404(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $education = $userB->educations()->create([
            'education_level' => 'S1',
            'program_name' => "User B's education",
        ]);

        Sanctum::actingAs($userA);

        $this->deleteJson("/api/me/educations/{$education->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('user_educations', [
            'id' => $education->id,
        ]);
    }

    /**
     * DELETE ID yang tidak ada menghasilkan 404.
     */
    public function test_delete_non_existent_education_returns_404(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->deleteJson('/api/me/educations/999999')
            ->assertNotFound();
    }

    /**
     * GET profile menyertakan educations.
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
     * Profile tanpa education menghasilkan educations: [].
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
     * GET profile hanya mengembalikan educations milik sendiri.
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
}
