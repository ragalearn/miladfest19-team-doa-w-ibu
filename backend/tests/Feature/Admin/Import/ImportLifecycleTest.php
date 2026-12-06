<?php

namespace Tests\Feature\Admin\Import;

use App\Models\ImportBatch;
use App\Models\ImportValidationError;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx as XlsxWriter;
use Tests\TestCase;

class ImportLifecycleTest extends TestCase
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

    private function createRealXlsxFile(string $filename = 'master_data.xlsx'): string
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Categories');
        $sheet->setCellValue('A1', 'code');
        $sheet->setCellValue('B1', 'name');
        $sheet->setCellValue('C1', 'description');
        $sheet->setCellValue('D1', 'publication_status');
        $sheet->setCellValue('A2', 'TECH');
        $sheet->setCellValue('B2', 'Teknologi');
        $sheet->setCellValue('C2', 'Bidang teknologi');
        $sheet->setCellValue('D2', 'draft');

        $tempFile = tempnam(sys_get_temp_dir(), 'cp_test_');
        $writer = new XlsxWriter($spreadsheet);
        $writer->save($tempFile);

        Storage::disk('local')->put('imports/' . $filename, file_get_contents($tempFile));
        unlink($tempFile);

        return 'imports/' . $filename;
    }

    private function createBatch(array $overrides = []): ImportBatch
    {
        return ImportBatch::create(array_merge([
            'uploaded_by' => $this->createAdmin()->id,
            'original_filename' => 'master_data.xlsx',
            'storage_path' => 'imports/test-uuid.xlsx',
            'storage_disk' => 'local',
            'file_size' => 2048,
            'file_hash' => sha1(uniqid('', true)),
            'template_version' => 'V3',
            'import_mode' => 'create_only',
            'status' => 'validated',
            'sheet_count' => 2,
            'total_rows' => 10,
            'valid_rows' => 8,
            'error_rows' => 2,
            'warning_rows' => 0,
            'duplicate_rows' => 0,
            'validation_summary' => ['can_commit' => false],
            'uploaded_at' => now(),
            'validated_at' => now(),
        ], $overrides));
    }

    public function test_guest_cannot_access_preview(): void
    {
        $batch = $this->createBatch();

        $this->getJson("/api/admin/imports/{$batch->id}/preview")
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_preview(): void
    {
        Sanctum::actingAs($this->createUser());

        $batch = $this->createBatch();

        $this->getJson("/api/admin/imports/{$batch->id}/preview")
            ->assertForbidden();
    }

    public function test_preview_nonexistent_batch_returns_404(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/imports/99999/preview')
            ->assertNotFound();
    }

    public function test_preview_returns_batch_summary(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $batch = $this->createBatch();

        $response = $this->getJson("/api/admin/imports/{$batch->id}/preview");

        $response->assertOk()
            ->assertJsonPath('data.batch_id', $batch->id)
            ->assertJsonPath('data.status', 'validated')
            ->assertJsonPath('data.template_version', 'V3')
            ->assertJsonPath('data.import_mode', 'create_only')
            ->assertJsonPath('data.total_rows', 10)
            ->assertJsonPath('data.valid_rows', 8)
            ->assertJsonPath('data.error_rows', 2)
            ->assertJsonPath('data.can_commit', false)
            ->assertJsonStructure([
                'data' => [
                    'batch_id', 'status', 'template_version', 'import_mode',
                    'sheet_count', 'total_rows', 'valid_rows', 'error_rows',
                    'warning_rows', 'duplicate_rows', 'can_commit',
                    'sheets', 'errors',
                ],
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_guest_cannot_access_detail(): void
    {
        $batch = $this->createBatch();

        $this->getJson("/api/admin/imports/{$batch->id}")
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_detail(): void
    {
        Sanctum::actingAs($this->createUser());

        $batch = $this->createBatch();

        $this->getJson("/api/admin/imports/{$batch->id}")
            ->assertForbidden();
    }

    public function test_detail_nonexistent_batch_returns_404(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/imports/99999')
            ->assertNotFound();
    }

    public function test_detail_returns_batch_metadata(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $batch = $this->createBatch();

        $response = $this->getJson("/api/admin/imports/{$batch->id}");

        $response->assertOk()
            ->assertJsonPath('data.id', $batch->id)
            ->assertJsonPath('data.original_filename', 'master_data.xlsx')
            ->assertJsonPath('data.file_size', 2048)
            ->assertJsonPath('data.template_version', 'V3')
            ->assertJsonPath('data.import_mode', 'create_only')
            ->assertJsonPath('data.status', 'validated')
            ->assertJsonStructure([
                'data' => [
                    'id', 'original_filename', 'storage_disk', 'file_size',
                    'file_hash', 'template_version', 'import_mode', 'status',
                    'sheet_count', 'total_rows', 'valid_rows', 'error_rows',
                    'warning_rows', 'duplicate_rows', 'validation_summary',
                    'uploaded_by', 'uploaded_at', 'validated_at',
                    'committed_at', 'created_at',
                ],
                'message',
                'meta',
                'request_id',
            ]);

        // Should NOT expose private storage path
        $this->assertArrayNotHasKey('storage_path', $response->json('data'));
    }

    public function test_guest_cannot_access_history(): void
    {
        $this->getJson('/api/admin/imports')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_history(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/imports')
            ->assertForbidden();
    }

    public function test_history_returns_empty_with_pagination(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $response = $this->getJson('/api/admin/imports');

        $response->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonStructure([
                'data',
                'message',
                'meta' => ['current_page', 'per_page', 'total', 'last_page'],
                'request_id',
            ]);
    }

    public function test_history_returns_paginated_batches(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->createBatch(['original_filename' => 'batch1.xlsx']);
        $this->createBatch(['original_filename' => 'batch2.xlsx']);
        $this->createBatch(['original_filename' => 'batch3.xlsx']);

        $response = $this->getJson('/api/admin/imports?per_page=2');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.last_page', 2);
    }

    public function test_history_sorted_by_created_at_desc(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $batch1 = $this->createBatch(['original_filename' => 'older.xlsx']);
        usleep(100000); // 0.1 second difference
        $batch2 = $this->createBatch(['original_filename' => 'newer.xlsx']);

        $response = $this->getJson('/api/admin/imports');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertSame('newer.xlsx', $data[0]['original_filename']);
        $this->assertSame('older.xlsx', $data[1]['original_filename']);
    }

    public function test_guest_cannot_access_error_report(): void
    {
        $batch = $this->createBatch();

        $this->getJson("/api/admin/imports/{$batch->id}/error-report")
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_error_report(): void
    {
        Sanctum::actingAs($this->createUser());

        $batch = $this->createBatch();

        $this->getJson("/api/admin/imports/{$batch->id}/error-report")
            ->assertForbidden();
    }

    public function test_error_report_nonexistent_batch_returns_404(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/imports/99999/error-report')
            ->assertNotFound();
    }

    public function test_error_report_no_errors_returns_404(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $batch = $this->createBatch(['error_rows' => 0]);

        $this->getJson("/api/admin/imports/{$batch->id}/error-report")
            ->assertNotFound();
    }

    public function test_error_report_with_errors_returns_xlsx(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $storagePath = $this->createRealXlsxFile();
        $batch = $this->createBatch([
            'storage_path' => $storagePath,
            'error_rows' => 2,
            'validation_summary' => ['can_commit' => false],
        ]);

        ImportValidationError::create([
            'import_batch_id' => $batch->id,
            'sheet_name' => 'Categories',
            'row_number' => 2,
            'column_name' => 'code',
            'error_code' => 'DUPLICATE_CODE',
            'severity' => 'critical',
            'message' => 'Kode duplikat.',
        ]);

        $response = $this->get("/api/admin/imports/{$batch->id}/error-report");

        $response->assertStatus(200)
            ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }

    public function test_history_does_not_expose_file_contents(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->createBatch(['original_filename' => 'sensitive.xlsx']);

        $response = $this->getJson('/api/admin/imports');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertArrayNotHasKey('storage_path', $data[0]);
        $this->assertArrayNotHasKey('validated_payload', $data[0]);
    }
}
