<?php

namespace Tests\Feature\Admin\Import;

use App\Models\ImportBatch;
use App\Models\ImportStagingRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ImportCommitTest extends TestCase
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

    private function createValidatedBatch(User $admin): ImportBatch
    {
        return ImportBatch::create([
            'uploaded_by' => $admin->id,
            'original_filename' => 'test.xlsx',
            'storage_path' => 'imports/test-uuid.xlsx',
            'storage_disk' => 'local',
            'file_size' => 1024,
            'file_hash' => sha1(uniqid('', true)),
            'template_version' => 'V3',
            'import_mode' => 'create_only',
            'status' => 'validated',
            'sheet_count' => 1,
            'total_rows' => 1,
            'valid_rows' => 1,
            'error_rows' => 0,
            'warning_rows' => 0,
            'duplicate_rows' => 0,
            'validation_summary' => ['can_commit' => true],
            'uploaded_at' => now(),
            'validated_at' => now(),
        ]);
    }

    public function test_guest_cannot_commit(): void
    {
        $batch = $this->createValidatedBatch($this->createAdmin());

        $this->postJson("/api/admin/imports/{$batch->id}/commit")
            ->assertUnauthorized();
    }

    public function test_user_cannot_commit(): void
    {
        Sanctum::actingAs($this->createUser());

        $batch = $this->createValidatedBatch($this->createAdmin());

        $this->postJson("/api/admin/imports/{$batch->id}/commit")
            ->assertForbidden();
    }

    public function test_commit_nonexistent_batch_returns_404(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/imports/99999/commit')
            ->assertNotFound();
    }

    public function test_commit_not_validated_batch_returns_409(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $batch = ImportBatch::create([
            'uploaded_by' => $this->createAdmin()->id,
            'original_filename' => 'test.xlsx',
            'storage_path' => 'imports/test-uuid.xlsx',
            'storage_disk' => 'local',
            'file_size' => 1024,
            'file_hash' => sha1(uniqid('', true)),
            'template_version' => 'V3',
            'import_mode' => 'create_only',
            'status' => 'uploaded',
            'uploaded_at' => now(),
        ]);

        $this->postJson("/api/admin/imports/{$batch->id}/commit")
            ->assertStatus(409);
    }

    public function test_commit_with_errors_returns_409(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $batch = ImportBatch::create([
            'uploaded_by' => $this->createAdmin()->id,
            'original_filename' => 'test.xlsx',
            'storage_path' => 'imports/test-uuid.xlsx',
            'storage_disk' => 'local',
            'file_size' => 1024,
            'file_hash' => sha1(uniqid('', true)),
            'template_version' => 'V3',
            'import_mode' => 'create_only',
            'status' => 'validated',
            'sheet_count' => 1,
            'total_rows' => 1,
            'valid_rows' => 0,
            'error_rows' => 1,
            'warning_rows' => 0,
            'duplicate_rows' => 0,
            'validation_summary' => ['can_commit' => false],
            'uploaded_at' => now(),
            'validated_at' => now(),
        ]);

        $this->postJson("/api/admin/imports/{$batch->id}/commit")
            ->assertStatus(409);
    }

    public function test_commit_validated_batch_with_empty_staging_succeeds(): void
    {
        $admin = $this->createAdmin();
        Sanctum::actingAs($admin);

        $batch = $this->createValidatedBatch($admin);

        $response = $this->postJson("/api/admin/imports/{$batch->id}/commit");

        $response->assertOk()
            ->assertJsonPath('data.status', 'committed')
            ->assertJsonStructure([
                'data' => ['batch_id', 'status', 'committed_counts', 'committed_at'],
                'message',
                'meta',
                'request_id',
            ]);

        $batch->refresh();
        $this->assertSame('committed', $batch->status);
        $this->assertNotNull($batch->committed_at);
    }

    public function test_commit_inserts_staging_records_transactionally(): void
    {
        $admin = $this->createAdmin();
        Sanctum::actingAs($admin);

        $batch = $this->createValidatedBatch($admin);

        // Create a valid staging record for a category
        ImportStagingRecord::create([
            'import_batch_id' => $batch->id,
            'sheet_name' => 'Categories',
            'row_number' => 2,
            'entity_type' => 'category',
            'unique_key' => 'TEST-CAT',
            'validated_payload' => [
                'code' => 'TEST-CAT',
                'name' => 'Test Category',
                'description' => 'A test category',
            ],
            'validation_state' => 'valid',
        ]);

        $this->postJson("/api/admin/imports/{$batch->id}/commit")
            ->assertOk();

        // Verify category was created as draft (not published)
        $this->assertDatabaseHas('occupation_categories', [
            'code' => 'TEST-CAT',
            'name' => 'Test Category',
            'publication_status' => 'draft',
        ]);

        // Verify not published
        $this->assertDatabaseMissing('occupation_categories', [
            'code' => 'TEST-CAT',
            'publication_status' => 'published',
        ]);
    }

    public function test_duplicate_commit_rejected(): void
    {
        $admin = $this->createAdmin();
        Sanctum::actingAs($admin);

        $batch = $this->createValidatedBatch($admin);
        $batch->update(['status' => 'committed', 'committed_at' => now()]);

        $this->postJson("/api/admin/imports/{$batch->id}/commit")
            ->assertStatus(409);
    }

    public function test_commit_records_audit_log(): void
    {
        $admin = $this->createAdmin();
        Sanctum::actingAs($admin);

        $batch = $this->createValidatedBatch($admin);

        $this->postJson("/api/admin/imports/{$batch->id}/commit")
            ->assertOk();

        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $batch->uploaded_by,
            'action' => 'import_commit',
            'entity_type' => 'import_batch',
            'entity_id' => $batch->id,
        ]);
    }
}
