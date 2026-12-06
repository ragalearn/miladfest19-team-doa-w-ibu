<?php

namespace Tests\Feature\Admin\Import;

use App\Models\ImportBatch;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ImportUploadTest extends TestCase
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

    private function fakeXlsxFile(string $name = 'test.xlsx'): UploadedFile
    {
        return UploadedFile::fake()->create($name, 1);
    }

    public function test_guest_cannot_upload(): void
    {
        $this->postJson('/api/admin/imports', [
            'file' => $this->fakeXlsxFile(),
        ])->assertUnauthorized();
    }

    public function test_user_cannot_upload(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->postJson('/api/admin/imports', [
            'file' => $this->fakeXlsxFile(),
        ])->assertForbidden();
    }

    public function test_upload_without_file_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/imports', [])
            ->assertUnprocessable()
            ->assertJsonStructure(['errors' => ['file']]);
    }

    public function test_upload_wrong_extension_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $file = UploadedFile::fake()->create('data.csv', 1);
        $this->postJson('/api/admin/imports', ['file' => $file])
            ->assertUnprocessable()
            ->assertJsonStructure(['errors' => ['file']]);
    }

    public function test_upload_xls_extension_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $file = UploadedFile::fake()->create('data.xls', 1);
        $this->postJson('/api/admin/imports', ['file' => $file])
            ->assertUnprocessable()
            ->assertJsonStructure(['errors' => ['file']]);
    }

    public function test_upload_xlsm_extension_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $file = UploadedFile::fake()->create('macro.xlsm', 1);
        $this->postJson('/api/admin/imports', ['file' => $file])
            ->assertUnprocessable()
            ->assertJsonStructure(['errors' => ['file']]);
    }

    public function test_admin_upload_creates_batch_record(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $file = $this->fakeXlsxFile('master_data.xlsx');

        $response = $this->postJson('/api/admin/imports', ['file' => $file]);

        $response->assertCreated()
            ->assertJsonStructure([
                'data' => [
                    'batch_id',
                    'status',
                    'original_filename',
                    'file_size',
                    'file_hash',
                    'template_version',
                    'import_mode',
                    'uploaded_at',
                ],
                'message',
                'meta',
                'request_id',
            ])
            ->assertJsonPath('data.status', 'uploaded')
            ->assertJsonPath('data.import_mode', 'create_only')
            ->assertJsonPath('data.template_version', 'V3')
            ->assertJsonPath('data.original_filename', 'master_data.xlsx');

        // Verify batch record in database
        $this->assertDatabaseHas('import_batches', [
            'status' => 'uploaded',
            'import_mode' => 'create_only',
            'template_version' => 'V3',
        ]);
    }

    public function test_upload_does_not_modify_master_data(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $initialCategories = \App\Models\OccupationCategory::count();

        $this->postJson('/api/admin/imports', [
            'file' => $this->fakeXlsxFile(),
        ])->assertCreated();

        $this->assertSame($initialCategories, \App\Models\OccupationCategory::count());
        $this->assertSame(0, \App\Models\Occupation::count());
        $this->assertSame(0, \App\Models\Skill::count());
    }

    public function test_upload_stores_file_privately(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $response = $this->postJson('/api/admin/imports', [
            'file' => $this->fakeXlsxFile(),
        ])->assertCreated();

        $batchId = $response->json('data.batch_id');
        $batch = ImportBatch::find($batchId);

        $this->assertNotNull($batch->storage_path);
        $this->assertStringStartsWith('imports/', $batch->storage_path);
        $this->assertStringNotContainsString('public', $batch->storage_path);
        $this->assertNotNull($batch->file_hash);
        $this->assertStringStartsWith('imports/', $batch->storage_path);
    }
}
