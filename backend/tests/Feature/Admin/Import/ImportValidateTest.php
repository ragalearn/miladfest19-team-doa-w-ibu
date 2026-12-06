<?php

namespace Tests\Feature\Admin\Import;

use App\Models\ImportBatch;
use App\Models\ImportValidationError;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx as XlsxWriter;
use Tests\TestCase;

class ImportValidateTest extends TestCase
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

    private function createRealXlsxFile(string $filename = 'test.xlsx'): string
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

    private function createUploadedBatch(array $overrides = []): ImportBatch
    {
        return ImportBatch::create(array_merge([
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
        ], $overrides));
    }

    public function test_guest_cannot_validate(): void
    {
        $batch = $this->createUploadedBatch();

        $this->postJson("/api/admin/imports/{$batch->id}/validate")
            ->assertUnauthorized();
    }

    public function test_user_cannot_validate(): void
    {
        Sanctum::actingAs($this->createUser());

        $batch = $this->createUploadedBatch();

        $this->postJson("/api/admin/imports/{$batch->id}/validate")
            ->assertForbidden();
    }

    public function test_validate_nonexistent_batch_returns_404(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/imports/99999/validate')
            ->assertNotFound();
    }

    public function test_validate_already_validated_batch_returns_409(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $batch = $this->createUploadedBatch(['status' => 'validated']);

        $this->postJson("/api/admin/imports/{$batch->id}/validate")
            ->assertStatus(409);
    }

    public function test_validate_failed_batch_returns_409(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $batch = $this->createUploadedBatch(['status' => 'failed']);

        $this->postJson("/api/admin/imports/{$batch->id}/validate")
            ->assertStatus(409);
    }

    public function test_validate_with_real_xlsx_sets_status_to_validated(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $storagePath = $this->createRealXlsxFile();
        $batch = $this->createUploadedBatch([
            'storage_path' => $storagePath,
            'original_filename' => 'test.xlsx',
        ]);

        $response = $this->postJson("/api/admin/imports/{$batch->id}/validate");

        $response->assertOk()
            ->assertJsonPath('data.status', 'validated')
            ->assertJsonPath('data.can_commit', true)
            ->assertJsonPath('message', 'Validasi selesai.');

        $batch->refresh();
        $this->assertSame('validated', $batch->status);
        $this->assertNotNull($batch->validated_at);
    }

    public function test_validate_status_transitions_uploaded_to_validated(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $storagePath = $this->createRealXlsxFile();
        $batch = $this->createUploadedBatch([
            'storage_path' => $storagePath,
        ]);

        $this->assertSame('uploaded', $batch->status);

        $this->postJson("/api/admin/imports/{$batch->id}/validate")
            ->assertOk();

        $batch->refresh();
        $this->assertSame('validated', $batch->status);
    }
}
