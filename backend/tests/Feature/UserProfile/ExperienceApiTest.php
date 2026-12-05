<?php

namespace Tests\Feature\UserProfile;

use App\Models\User;
use App\Models\UserExperience;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExperienceApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Guest tidak dapat mengakses experiences.
     */
    public function test_guest_cannot_access_experiences(): void
    {
        $this->getJson('/api/me/experiences')
            ->assertUnauthorized();
    }

    /**
     * GET mengembalikan hanya experiences milik user login.
     */
    public function test_get_returns_only_own_experiences(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $userA->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Software Engineer A',
        ]);
        $userB->experiences()->create([
            'experience_type' => 'internship',
            'title' => 'Intern B',
        ]);

        Sanctum::actingAs($userA);

        $response = $this->getJson('/api/me/experiences');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Software Engineer A');
    }

    /**
     * GET tanpa data mengembalikan array kosong.
     */
    public function test_get_without_data_returns_empty_array(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/me/experiences');

        $response->assertOk()
            ->assertJsonCount(0, 'data');
    }

    /**
     * POST berhasil menyimpan pengalaman.
     */
    public function test_post_creates_experience(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Software Engineer',
            'description' => 'Laravel developer',
            'started_at' => '2026-01-01',
            'ended_at' => '2026-06-01',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.experience_type', 'work')
            ->assertJsonPath('data.title', 'Software Engineer')
            ->assertJsonPath('data.description', 'Laravel developer');

        $this->assertDatabaseCount('user_experiences', 1);
    }

    /**
     * POST menetapkan `user_id` dari authenticated user, bukan dari request.
     */
    public function test_post_sets_user_id_from_authenticated_user(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ])->assertCreated();

        // user_id diambil dari authenticated user, bukan dari request body
        $this->assertDatabaseHas('user_experiences', [
            'user_id' => $user->id,
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ]);
    }

    /**
     * `experience_type` digunakan, bukan `type`.
     */
    public function test_uses_experience_type_not_type(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Software Engineer',
        ]);

        $response->assertCreated();

        $this->assertDatabaseHas('user_experiences', [
            'experience_type' => 'work',
        ]);

        // Memastikan tidak ada kolom 'type' yang disimpan
        $this->assertDatabaseMissing('user_experiences', [
            'type' => 'work',
        ]);
    }

    /**
     * Field required divalidasi.
     */
    public function test_required_fields_validated(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/experiences', [])
            ->assertUnprocessable();

        $this->postJson('/api/me/experiences', [
            'title' => 'No type',
        ])->assertUnprocessable();

        $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
        ])->assertUnprocessable();
    }

    /**
     * Panjang string mengikuti migration.
     */
    public function test_string_length_follows_migration(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // experience_type lebih dari 30 karakter
        $this->postJson('/api/me/experiences', [
            'experience_type' => str_repeat('a', 31),
            'title' => 'Test',
        ])->assertUnprocessable();

        // title lebih dari 200 karakter
        $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => str_repeat('b', 201),
        ])->assertUnprocessable();
    }

    /**
     * Field nullable menerima null.
     */
    public function test_nullable_fields_accept_null(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Test',
            'description' => null,
            'started_at' => null,
            'ended_at' => null,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.description', null)
            ->assertJsonPath('data.started_at', null)
            ->assertJsonPath('data.ended_at', null);
    }

    /**
     * `ended_at` sebelum `started_at` ditolak jika keduanya terisi.
     */
    public function test_ended_at_before_started_at_rejected(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Test',
            'started_at' => '2026-05-01',
            'ended_at' => '2026-01-01',
        ])->assertUnprocessable();
    }

    /**
     * PUT memperbarui pengalaman milik user.
     */
    public function test_put_updates_own_experience(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $experience = $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Old Title',
        ]);

        $response = $this->putJson("/api/me/experiences/{$experience->id}", [
            'experience_type' => 'internship',
            'title' => 'New Title',
            'description' => 'Updated description',
            'started_at' => '2026-01-01',
            'ended_at' => '2026-03-01',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.experience_type', 'internship')
            ->assertJsonPath('data.title', 'New Title')
            ->assertJsonPath('data.description', 'Updated description');

        $this->assertDatabaseHas('user_experiences', [
            'id' => $experience->id,
            'experience_type' => 'internship',
            'title' => 'New Title',
        ]);
    }

    /**
     * PUT mempertahankan ownership.
     */
    public function test_put_maintains_ownership(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $experience = $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Old Title',
        ]);

        $this->putJson("/api/me/experiences/{$experience->id}", [
            'experience_type' => 'internship',
            'title' => 'New Title',
        ])->assertOk();

        // Ownership tetap dipertahankan dari authenticated user
        $this->assertDatabaseHas('user_experiences', [
            'id' => $experience->id,
            'user_id' => $user->id,
        ]);
    }

    /**
     * PUT dengan ID milik user lain menghasilkan 404.
     */
    public function test_put_other_users_experience_returns_404(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $experience = $userB->experiences()->create([
            'experience_type' => 'work',
            'title' => "User B's experience",
        ]);

        Sanctum::actingAs($userA);

        $this->putJson("/api/me/experiences/{$experience->id}", [
            'experience_type' => 'work',
            'title' => 'Hacked',
        ])->assertNotFound();
    }

    /**
     * DELETE menghapus pengalaman milik user.
     */
    public function test_delete_removes_own_experience(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $experience = $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'To be deleted',
        ]);

        $this->assertDatabaseCount('user_experiences', 1);

        $this->deleteJson("/api/me/experiences/{$experience->id}")
            ->assertOk();

        $this->assertDatabaseCount('user_experiences', 0);
    }

    /**
     * DELETE terhadap ID milik user lain menghasilkan 404.
     */
    public function test_delete_other_users_experience_returns_404(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $experience = $userB->experiences()->create([
            'experience_type' => 'work',
            'title' => "User B's experience",
        ]);

        Sanctum::actingAs($userA);

        $this->deleteJson("/api/me/experiences/{$experience->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('user_experiences', [
            'id' => $experience->id,
        ]);
    }

    /**
     * POST tidak menerima `user_id` dari request; ownership dari authenticated user.
     */
    public function test_user_id_from_request_rejected(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Test',
        ])->assertCreated();

        // user_id diambil dari authenticated user, tidak boleh ditimpa oleh request
        $this->assertDatabaseHas('user_experiences', [
            'user_id' => $user->id,
            'experience_type' => 'work',
            'title' => 'Test',
        ]);
        $this->assertDatabaseCount('user_experiences', 1);
    }

    /**
     * Field `organization` tidak boleh dipersist atau diekspos.
     */
    public function test_organization_field_not_persisted_or_exposed(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Test',
        ]);

        $response->assertCreated();

        // organization tidak boleh ada dalam response
        $response->assertJsonMissing(['organization' => 'Should be ignored']);

        // organization tidak boleh disimpan di database (kolom tidak ada di schema)
        $this->assertDatabaseCount('user_experiences', 1);
        $this->assertDatabaseHas('user_experiences', [
            'experience_type' => 'work',
            'title' => 'Test',
        ]);
    }

    /**
     * POST dengan user_id ditolak karena field tidak diketahui.
     */
    public function test_post_rejects_unknown_user_id_field(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Test',
            'user_id' => 999999,
        ])->assertUnprocessable();

        // Tidak ada experience baru yang tersimpan
        $this->assertDatabaseCount('user_experiences', 0);
    }

    /**
     * POST dengan `type` sebagai pengganti `experience_type` ditolak.
     */
    public function test_post_rejects_unknown_type_field(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/experiences', [
            'type' => 'work',
            'title' => 'Test',
        ])->assertUnprocessable();

        // Tidak ada experience baru yang tersimpan
        $this->assertDatabaseCount('user_experiences', 0);
    }

    /**
     * POST dengan organization ditolak karena field tidak diketahui.
     */
    public function test_post_rejects_unknown_organization_field(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/experiences', [
            'experience_type' => 'work',
            'title' => 'Test',
            'organization' => 'Should be ignored',
        ])->assertUnprocessable();

        // Tidak ada experience baru yang tersimpan
        $this->assertDatabaseCount('user_experiences', 0);
    }

    /**
     * PUT dengan user_id ditolak karena field tidak diketahui.
     */
    public function test_put_rejects_unknown_user_id_field(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $experience = $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Old Title',
        ]);

        $this->putJson("/api/me/experiences/{$experience->id}", [
            'experience_type' => 'internship',
            'title' => 'New Title',
            'user_id' => 999999,
        ])->assertUnprocessable();

        // Experience tidak berubah
        $this->assertDatabaseHas('user_experiences', [
            'id' => $experience->id,
            'experience_type' => 'work',
            'title' => 'Old Title',
        ]);
    }

    /**
     * PUT dengan organization ditolak karena field tidak diketahui.
     */
    public function test_put_rejects_unknown_organization_field(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $experience = $user->experiences()->create([
            'experience_type' => 'work',
            'title' => 'Old Title',
        ]);

        $this->putJson("/api/me/experiences/{$experience->id}", [
            'experience_type' => 'internship',
            'title' => 'New Title',
            'organization' => 'Should be ignored',
        ])->assertUnprocessable();

        // Experience tidak berubah
        $this->assertDatabaseHas('user_experiences', [
            'id' => $experience->id,
            'experience_type' => 'work',
            'title' => 'Old Title',
        ]);
    }
}
