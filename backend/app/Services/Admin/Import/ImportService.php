<?php

namespace App\Services\Admin\Import;

use App\Models\DataSource;
use App\Models\EducationProgram;
use App\Models\ImportBatch;
use App\Models\ImportBatchSheet;
use App\Models\ImportStagingRecord;
use App\Models\ImportValidationError;
use App\Models\Industry;
use App\Models\Occupation;
use App\Models\OccupationEducation;
use App\Models\OccupationWorkplace;
use App\Models\User;
use App\Models\WorkplaceType;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * ImportService — manajemen siklus hidup impor master data Excel.
 *
 * Semua hasil commit selalu Draft. Tidak ada jalur import yang dapat
 * mempublikasikan konten secara otomatis.
 */
class ImportService
{
    const TEMPLATE_VERSION = 'V3';
    const IMPORT_MODE = 'create_only';
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
    const MAX_SHEETS = 12;
    const MAX_ROWS_PER_SHEET = 5000;
    const MAX_TOTAL_ROWS = 20000;
    const ALLOWED_EXTENSION = 'xlsx';
    const ALLOWED_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    const TEMPLATE_FILENAME = 'CareerPath_Master_Data_Template_V3.xlsx';

    const STATUS_UPLOADED = 'uploaded';
    const STATUS_VALIDATING = 'validating';
    const STATUS_VALIDATED = 'validated';
    const STATUS_COMMITTED = 'committed';
    const STATUS_FAILED = 'failed';

    const SEVERITY_CRITICAL = 'critical';
    const SEVERITY_WARNING = 'warning';
    const SEVERITY_INFO = 'info';

    const RELATIONSHIP_TYPES = ['Formal', 'Relevant', 'Alternative'];

    /**
     * Header kontrak per sheet V3. Urutan array menentukan urutan sheet.
     */
    private const SHEET_HEADERS = [
        'Categories' => ['code', 'name', 'description'],
        'Subcategories' => ['code', 'category_code', 'name', 'description'],
        'Groups' => ['code', 'subcategory_code', 'name', 'description'],
        'Occupations' => ['code', 'group_code', 'name', 'slug', 'summary'],
        'Skills' => ['code', 'name', 'description'],
        'Occupation Skills' => ['occupation_code', 'skill_code', 'requirement_type', 'target_level', 'priority'],
        'Education Programs' => ['code', 'level', 'field', 'program_name', 'description'],
        'Industries' => ['code', 'name', 'description'],
        'Workplace Types' => ['code', 'industry_code', 'name', 'description'],
        'Occupation Educations' => ['occupation_code', 'education_program_code', 'relationship_type', 'is_mandatory', 'rationale', 'source_code'],
        'Occupation Workplaces' => ['occupation_code', 'workplace_type_code', 'relevance_reason', 'activity_example', 'source_code'],
    ];

    /**
     * Urutan commit menjaga parent lebih dulu daripada child.
     */
    private const COMMIT_ORDER = [
        'category' => 10,
        'subcategory' => 20,
        'group' => 30,
        'occupation' => 40,
        'skill' => 50,
        'education_program' => 60,
        'industry' => 70,
        'workplace_type' => 80,
        'occupation_skill' => 90,
        'occupation_education' => 100,
        'occupation_workplace' => 110,
    ];

    /**
     * Upload file Excel dan buat record batch.
     *
     * @return array{ImportBatch|null, string|null} Batch dan error message (null jika sukses)
     */
    public function upload(UploadedFile $file, User $user): array
    {
        $extension = $file->getClientOriginalExtension();
        if (strtolower($extension) !== self::ALLOWED_EXTENSION) {
            return [null, 'Hanya file .xlsx yang diperbolehkan.'];
        }

        $mime = $file->getMimeType();
        if ($mime !== self::ALLOWED_MIME) {
            return [null, 'MIME type file tidak valid. Harus .xlsx.'];
        }

        if ($file->getSize() > self::MAX_FILE_SIZE) {
            return [null, 'Ukuran file melebihi 10 MB.'];
        }

        $fileHash = hash_file('sha256', $file->getRealPath());

        $existing = ImportBatch::where('file_hash', $fileHash)->first();
        if ($existing) {
            return [null, 'File dengan konten identik sudah diimpor sebelumnya (batch #' . $existing->id . ').'];
        }

        $internalName = 'imports/' . Str::uuid() . '.' . self::ALLOWED_EXTENSION;

        Storage::disk('local')->put($internalName, file_get_contents($file->getRealPath()));

        $batch = ImportBatch::create([
            'uploaded_by' => $user->id,
            'original_filename' => $file->getClientOriginalName(),
            'storage_path' => $internalName,
            'storage_disk' => 'local',
            'file_size' => $file->getSize(),
            'file_hash' => $fileHash,
            'template_version' => self::TEMPLATE_VERSION,
            'import_mode' => self::IMPORT_MODE,
            'status' => self::STATUS_UPLOADED,
            'uploaded_at' => now(),
        ]);

        \App\Models\AuditLog::create([
            'actor_id' => $user->id,
            'action' => 'import_upload',
            'entity_type' => 'import_batch',
            'entity_id' => $batch->id,
            'new_values' => [
                'original_filename' => $batch->original_filename,
                'file_size' => $batch->file_size,
                'file_hash' => $batch->file_hash,
            ],
            'request_id' => request()->attributes->get('request_id'),
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'created_at' => now(),
        ]);

        return [$batch, null];
    }

    /**
     * Unduh template V3 (.xlsx) dengan seluruh sheet master data.
     */
    public function downloadTemplate()
    {
        if (! class_exists(\PhpOffice\PhpSpreadsheet\Spreadsheet::class)) {
            throw new \RuntimeException(
                'phpoffice/phpspreadsheet tidak terinstall. ' .
                'Tambahkan dependency melalui composer require phpoffice/phpspreadsheet.'
            );
        }

        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $first = true;

        foreach (self::SHEET_HEADERS as $title => $headers) {
            $sheet = $first ? $spreadsheet->getActiveSheet() : $spreadsheet->createSheet();
            $first = false;
            $sheet->setTitle($title);

            foreach ($headers as $index => $header) {
                $column = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($index + 1);
                $sheet->setCellValue($column . '1', $header);
            }

            $sheet->freezePane('A2');
        }

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'cp_template_');
        $writer->save($tempFile);

        return response()->download($tempFile, self::TEMPLATE_FILENAME, [
            'Content-Type' => self::ALLOWED_MIME,
            'Content-Disposition' => 'attachment; filename="' . self::TEMPLATE_FILENAME . '"',
        ])->deleteFileAfterSend(true);
    }

    /**
     * Validasi workbook dan simpan hasil ke staging.
     *
     * @return array{bool, string|null} Sukses dan error message
     */
    public function validate(ImportBatch $batch): array
    {
        $batch->update(['status' => self::STATUS_VALIDATING]);

        if (! class_exists(\PhpOffice\PhpSpreadsheet\Spreadsheet::class)) {
            throw new \RuntimeException(
                'phpoffice/phpspreadsheet tidak terinstall. Tidak dapat memvalidasi workbook .xlsx.'
            );
        }

        $filePath = $batch->storage_path;
        if (! Storage::disk($batch->storage_disk)->exists($filePath)) {
            $batch->update(['status' => self::STATUS_FAILED]);
            return [false, 'File asli tidak tersedia di storage.'];
        }

        $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load(
            Storage::disk($batch->storage_disk)->path($filePath)
        );

        $sheetCount = $spreadsheet->getSheetCount();
        if ($sheetCount > self::MAX_SHEETS) {
            $batch->update(['status' => self::STATUS_FAILED]);
            return [false, 'Jumlah sheet melebihi batas maksimal ' . self::MAX_SHEETS . '.'];
        }

        $workbookCodes = $this->collectWorkbookCodes($spreadsheet);

        $totalRows = 0;
        $totalValid = 0;
        $totalErrors = 0;
        $totalWarnings = 0;
        $totalDuplicates = 0;

        $allErrors = [];
        $allStaging = [];

        foreach ($spreadsheet->getAllSheets() as $sheet) {
            $sheetName = $sheet->getTitle();
            $entityType = $this->detectEntityType($sheetName);
            $highestRow = $sheet->getHighestRow();

            if ($highestRow < 2) {
                ImportBatchSheet::create([
                    'import_batch_id' => $batch->id,
                    'sheet_name' => $sheetName,
                    'entity_type' => $entityType,
                    'status' => 'valid',
                    'total_rows' => 0,
                ]);
                continue;
            }

            $headers = $this->readHeaders($sheet);

            if (empty($headers)) {
                ImportBatchSheet::create([
                    'import_batch_id' => $batch->id,
                    'sheet_name' => $sheetName,
                    'entity_type' => $entityType,
                    'status' => 'has_errors',
                    'total_rows' => 0,
                ]);
                continue;
            }

            $sheetRows = 0;
            $sheetValid = 0;
            $sheetErrors = 0;
            $sheetWarnings = 0;
            $sheetDuplicates = 0;
            $seenCodes = [];
            $seenPairs = [];

            for ($row = 2; $row <= $highestRow; $row++) {
                $rowData = [];
                $hasData = false;
                $hasFormulaError = false;

                foreach ($headers as $idx => $header) {
                    $col = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($idx + 1);
                    $value = $sheet->getCell($col . $row)->getValue();

                    if (is_string($value) && str_starts_with($value, '=')) {
                        $allErrors[] = [
                            'batch_id' => $batch->id,
                            'sheet_name' => $sheetName,
                            'row_number' => $row,
                            'column_name' => $header,
                            'error_code' => 'FORMULA_NOT_ALLOWED',
                            'severity' => self::SEVERITY_CRITICAL,
                            'message' => 'Formula tidak diperbolehkan pada kolom data impor.',
                        ];
                        $sheetErrors++;
                        $hasFormulaError = true;
                        continue;
                    }

                    $rowData[$header] = $value;
                    if ($value !== null && $value !== '') {
                        $hasData = true;
                    }
                }

                if (! $hasData) {
                    continue;
                }

                $sheetRows++;
                $totalRows++;

                if ($hasFormulaError) {
                    continue;
                }

                $codeKey = isset($rowData['code']) && $rowData['code'] !== ''
                    ? trim((string) $rowData['code'])
                    : null;

                if ($codeKey !== null) {
                    if (isset($seenCodes[$codeKey])) {
                        $allErrors[] = [
                            'batch_id' => $batch->id,
                            'sheet_name' => $sheetName,
                            'row_number' => $row,
                            'column_name' => 'code',
                            'error_code' => 'DUPLICATE_CODE_IN_WORKBOOK',
                            'severity' => self::SEVERITY_CRITICAL,
                            'message' => 'Kode "' . $codeKey . '" duplikat dalam sheet yang sama.',
                        ];
                        $sheetErrors++;
                        $sheetDuplicates++;
                        continue;
                    }
                    $seenCodes[$codeKey] = true;
                }

                $rowErrors = $this->validateMasterDataRow($entityType, $rowData, $workbookCodes);

                if (count($rowErrors) === 0) {
                    $pairKey = $this->mappingPairKey($entityType, $rowData);

                    if ($pairKey !== null) {
                        if (isset($seenPairs[$pairKey]) || $this->mappingExists($entityType, $rowData)) {
                            $rowErrors[] = [
                                'column_name' => $entityType === 'occupation_education'
                                    ? 'education_program_code'
                                    : 'workplace_type_code',
                                'error_code' => 'DUPLICATE_MAPPING',
                                'message' => 'Kombinasi profesi dan master tujuan sudah ada.',
                            ];
                            $sheetDuplicates++;
                        } else {
                            $seenPairs[$pairKey] = true;
                        }
                    }
                }

                if (count($rowErrors) > 0) {
                    foreach ($rowErrors as $error) {
                        $allErrors[] = [
                            'batch_id' => $batch->id,
                            'sheet_name' => $sheetName,
                            'row_number' => $row,
                            'column_name' => $error['column_name'],
                            'error_code' => $error['error_code'],
                            'severity' => self::SEVERITY_CRITICAL,
                            'message' => $error['message'],
                        ];
                        $sheetErrors++;
                    }

                    continue;
                }

                $allStaging[] = [
                    'import_batch_id' => $batch->id,
                    'sheet_name' => $sheetName,
                    'row_number' => $row,
                    'entity_type' => $entityType,
                    'unique_key' => $codeKey,
                    'validated_payload' => $this->normalizePayload($rowData),
                    'validation_state' => 'valid',
                ];
                $sheetValid++;
                $totalValid++;
            }

            ImportBatchSheet::create([
                'import_batch_id' => $batch->id,
                'sheet_name' => $sheetName,
                'entity_type' => $entityType,
                'status' => $sheetErrors > 0 ? 'has_errors' : 'valid',
                'total_rows' => $sheetRows,
                'valid_rows' => $sheetValid,
                'error_rows' => $sheetErrors,
                'warning_rows' => $sheetWarnings,
                'duplicate_rows' => $sheetDuplicates,
            ]);
        }

        if (count($allErrors) > 0) {
            ImportValidationError::insert($allErrors);
        }

        if (count($allStaging) > 0) {
            foreach ($allStaging as &$record) {
                $record['validated_payload'] = json_encode($record['validated_payload']);
            }
            ImportStagingRecord::insert($allStaging);
        }

        $totalErrors = count($allErrors);
        $batch->update([
            'status' => self::STATUS_VALIDATED,
            'sheet_count' => $sheetCount,
            'total_rows' => $totalRows,
            'valid_rows' => $totalValid,
            'error_rows' => $totalErrors,
            'warning_rows' => $totalWarnings,
            'duplicate_rows' => $totalDuplicates,
            'validation_summary' => [
                'sheets' => $sheetCount,
                'total_rows' => $totalRows,
                'valid_rows' => $totalValid,
                'error_rows' => $totalErrors,
                'warning_rows' => $totalWarnings,
                'duplicate_rows' => $totalDuplicates,
                'can_commit' => $totalErrors === 0,
            ],
            'validated_at' => now(),
        ]);

        return [$totalErrors === 0, null];
    }

    /**
     * Preview batch dengan ringkasan per-sheet.
     */
    public function preview(ImportBatch $batch): array
    {
        $sheets = $batch->sheets()->get()->map(function ($sheet) {
            return [
                'sheet_name' => $sheet->sheet_name,
                'entity_type' => $sheet->entity_type,
                'status' => $sheet->status,
                'total_rows' => $sheet->total_rows,
                'valid_rows' => $sheet->valid_rows,
                'error_rows' => $sheet->error_rows,
                'warning_rows' => $sheet->warning_rows,
                'duplicate_rows' => $sheet->duplicate_rows,
            ];
        });

        $errors = $batch->validationErrors()
            ->select('sheet_name', 'row_number', 'column_name', 'error_code', 'severity', 'message')
            ->get()
            ->map(function ($e) {
                return [
                    'sheet_name' => $e->sheet_name,
                    'row_number' => $e->row_number,
                    'column_name' => $e->column_name,
                    'error_code' => $e->error_code,
                    'severity' => $e->severity,
                    'message' => $e->message,
                ];
            });

        return [
            'batch_id' => $batch->id,
            'status' => $batch->status,
            'template_version' => $batch->template_version,
            'import_mode' => $batch->import_mode,
            'sheet_count' => $batch->sheet_count,
            'total_rows' => $batch->total_rows,
            'valid_rows' => $batch->valid_rows,
            'error_rows' => $batch->error_rows,
            'warning_rows' => $batch->warning_rows,
            'duplicate_rows' => $batch->duplicate_rows,
            'can_commit' => $batch->status === self::STATUS_VALIDATED && $batch->error_rows === 0,
            'sheets' => $sheets,
            'errors' => $errors,
        ];
    }

    /**
     * Commit staging records ke master tables dalam satu transaksi.
     *
     * @return array{bool, string|null} Sukses dan error message
     */
    public function commit(ImportBatch $batch, User $user): array
    {
        if ($batch->status !== self::STATUS_VALIDATED) {
            return [false, 'Batch belum divalidasi atau sudah committed.'];
        }

        if ($batch->error_rows > 0) {
            return [false, 'Tidak dapat commit batch yang memiliki critical error.'];
        }

        $staging = ImportStagingRecord::where('import_batch_id', $batch->id)
            ->where('validation_state', 'valid')
            ->get()
            ->sortBy(function ($record) {
                return [
                    self::COMMIT_ORDER[$record->entity_type] ?? 999,
                    $record->sheet_name,
                    $record->row_number,
                ];
            });

        $committedCounts = [
            'categories' => 0,
            'subcategories' => 0,
            'groups' => 0,
            'occupations' => 0,
            'skills' => 0,
            'occupation_skills' => 0,
            'education_programs' => 0,
            'industries' => 0,
            'workplace_types' => 0,
            'occupation_educations' => 0,
            'occupation_workplaces' => 0,
        ];

        try {
            DB::transaction(function () use ($batch, $staging, $user, &$committedCounts) {
                foreach ($staging as $record) {
                    $payload = $record->validated_payload;

                    switch ($record->entity_type) {
                        case 'category':
                            if (! \App\Models\OccupationCategory::where('code', $payload['code'] ?? null)->exists()) {
                                \App\Models\OccupationCategory::create([
                                    'code' => $payload['code'],
                                    'name' => $payload['name'],
                                    'description' => $payload['description'] ?? null,
                                    'publication_status' => 'draft',
                                ]);
                                $committedCounts['categories']++;
                            }
                            break;

                        case 'subcategory':
                            $category = \App\Models\OccupationCategory::where('code', $payload['category_code'] ?? null)->first();
                            if (! $category) {
                                throw new \RuntimeException('Kategori "' . ($payload['category_code'] ?? '-') . '" tidak ditemukan.');
                            }
                            if (! \App\Models\OccupationSubcategory::where('code', $payload['code'] ?? null)->where('category_id', $category->id)->exists()) {
                                \App\Models\OccupationSubcategory::create([
                                    'category_id' => $category->id,
                                    'code' => $payload['code'],
                                    'name' => $payload['name'],
                                    'publication_status' => 'draft',
                                ]);
                                $committedCounts['subcategories']++;
                            }
                            break;

                        case 'group':
                            $subcategory = \App\Models\OccupationSubcategory::where('code', $payload['subcategory_code'] ?? null)->first();
                            if (! $subcategory) {
                                throw new \RuntimeException('Subkategori "' . ($payload['subcategory_code'] ?? '-') . '" tidak ditemukan.');
                            }
                            if (! \App\Models\OccupationGroup::where('code', $payload['code'] ?? null)->where('subcategory_id', $subcategory->id)->exists()) {
                                \App\Models\OccupationGroup::create([
                                    'subcategory_id' => $subcategory->id,
                                    'code' => $payload['code'],
                                    'name' => $payload['name'],
                                    'description' => $payload['description'] ?? null,
                                    'publication_status' => 'draft',
                                ]);
                                $committedCounts['groups']++;
                            }
                            break;

                        case 'occupation':
                            $group = \App\Models\OccupationGroup::where('code', $payload['group_code'] ?? null)->first();
                            if (! $group) {
                                throw new \RuntimeException('Grup "' . ($payload['group_code'] ?? '-') . '" tidak ditemukan.');
                            }
                            if (! Occupation::where('code', $payload['code'] ?? null)->where('group_id', $group->id)->exists()) {
                                Occupation::create([
                                    'group_id' => $group->id,
                                    'code' => $payload['code'],
                                    'slug' => $payload['slug'] ?? Str::slug($payload['name'] ?? ''),
                                    'name' => $payload['name'],
                                    'summary' => $payload['summary'] ?? null,
                                    'publication_status' => 'draft',
                                ]);
                                $committedCounts['occupations']++;
                            }
                            break;

                        case 'skill':
                            if (! \App\Models\Skill::where('code', $payload['code'] ?? null)->exists()) {
                                \App\Models\Skill::create([
                                    'code' => $payload['code'],
                                    'name' => $payload['name'],
                                    'description' => $payload['description'] ?? null,
                                ]);
                                $committedCounts['skills']++;
                            }
                            break;

                        case 'education_program':
                            if (! EducationProgram::where('code', $payload['code'] ?? null)->exists()) {
                                EducationProgram::create([
                                    'code' => $payload['code'],
                                    'level' => $payload['level'],
                                    'field' => $payload['field'],
                                    'program_name' => $payload['program_name'],
                                    'description' => $payload['description'] ?? null,
                                    'publication_status' => 'draft',
                                ]);
                                $committedCounts['education_programs']++;
                            }
                            break;

                        case 'industry':
                            if (! Industry::where('code', $payload['code'] ?? null)->exists()) {
                                Industry::create([
                                    'code' => $payload['code'],
                                    'name' => $payload['name'],
                                    'description' => $payload['description'] ?? null,
                                    'publication_status' => 'draft',
                                ]);
                                $committedCounts['industries']++;
                            }
                            break;

                        case 'workplace_type':
                            $industry = Industry::where('code', $payload['industry_code'] ?? null)->first();
                            if (! $industry) {
                                throw new \RuntimeException('Industri "' . ($payload['industry_code'] ?? '-') . '" tidak ditemukan.');
                            }
                            if (! WorkplaceType::where('code', $payload['code'] ?? null)->exists()) {
                                WorkplaceType::create([
                                    'industry_id' => $industry->id,
                                    'code' => $payload['code'],
                                    'name' => $payload['name'],
                                    'description' => $payload['description'] ?? null,
                                    'publication_status' => 'draft',
                                ]);
                                $committedCounts['workplace_types']++;
                            }
                            break;

                        case 'occupation_skill':
                            $occupation = Occupation::where('code', $payload['occupation_code'] ?? null)->first();
                            $skill = \App\Models\Skill::where('code', $payload['skill_code'] ?? null)->first();
                            if (! $occupation || ! $skill) {
                                throw new \RuntimeException('Profesi atau skill pada relasi occupation_skills tidak ditemukan.');
                            }
                            if (! \App\Models\OccupationSkill::where('occupation_id', $occupation->id)->where('skill_id', $skill->id)->exists()) {
                                \App\Models\OccupationSkill::create([
                                    'occupation_id' => $occupation->id,
                                    'skill_id' => $skill->id,
                                    'requirement_type' => $payload['requirement_type'] ?? 'required',
                                    'target_level' => $payload['target_level'] ?? null,
                                    'priority' => $payload['priority'] ?? null,
                                ]);
                                $committedCounts['occupation_skills']++;
                            }
                            break;

                        case 'occupation_education':
                            $occupation = Occupation::where('code', $payload['occupation_code'] ?? null)->first();
                            $program = EducationProgram::where('code', $payload['education_program_code'] ?? null)->first();
                            if (! $occupation || ! $program) {
                                throw new \RuntimeException('Profesi atau program pendidikan pada relasi occupation_educations tidak ditemukan.');
                            }
                            if (! OccupationEducation::where('occupation_id', $occupation->id)
                                ->where('education_program_id', $program->id)
                                ->exists()) {
                                OccupationEducation::create([
                                    'occupation_id' => $occupation->id,
                                    'education_program_id' => $program->id,
                                    'relationship_type' => $this->normalizeRelationshipType($payload['relationship_type'] ?? 'Formal'),
                                    'is_mandatory' => $this->parseBoolean($payload['is_mandatory'] ?? false),
                                    'rationale' => $payload['rationale'] ?? null,
                                    'source_id' => $this->resolveSourceId($payload['source_code'] ?? null),
                                ]);
                                $committedCounts['occupation_educations']++;
                            }
                            break;

                        case 'occupation_workplace':
                            $occupation = Occupation::where('code', $payload['occupation_code'] ?? null)->first();
                            $workplaceType = WorkplaceType::where('code', $payload['workplace_type_code'] ?? null)->first();
                            if (! $occupation || ! $workplaceType) {
                                throw new \RuntimeException('Profesi atau tipe tempat kerja pada relasi occupation_workplaces tidak ditemukan.');
                            }
                            if (! OccupationWorkplace::where('occupation_id', $occupation->id)
                                ->where('workplace_type_id', $workplaceType->id)
                                ->exists()) {
                                OccupationWorkplace::create([
                                    'occupation_id' => $occupation->id,
                                    'workplace_type_id' => $workplaceType->id,
                                    'relevance_reason' => $payload['relevance_reason'] ?? null,
                                    'activity_example' => $payload['activity_example'] ?? null,
                                    'source_id' => $this->resolveSourceId($payload['source_code'] ?? null),
                                ]);
                                $committedCounts['occupation_workplaces']++;
                            }
                            break;
                    }
                }

                $batch->update([
                    'status' => self::STATUS_COMMITTED,
                    'committed_at' => now(),
                    'validation_summary' => array_merge(
                        $batch->validation_summary ?? [],
                        ['committed_counts' => $committedCounts]
                    ),
                ]);

                \App\Models\AuditLog::create([
                    'actor_id' => $user->id,
                    'action' => 'import_commit',
                    'entity_type' => 'import_batch',
                    'entity_id' => $batch->id,
                    'new_values' => [
                        'status' => 'committed',
                        'committed_counts' => $committedCounts,
                    ],
                    'request_id' => request()->attributes->get('request_id'),
                    'ip_address' => request()->ip(),
                    'user_agent' => request()->userAgent(),
                    'created_at' => now(),
                ]);
            });
        } catch (\Throwable $e) {
            $batch->update(['status' => self::STATUS_FAILED]);

            return [false, $e->getMessage()];
        }

        return [true, null];
    }

    /**
     * Dapatkan detail batch untuk endpoint detail.
     */
    public function detail(ImportBatch $batch): array
    {
        return [
            'id' => $batch->id,
            'original_filename' => $batch->original_filename,
            'storage_disk' => $batch->storage_disk,
            'file_size' => $batch->file_size,
            'file_hash' => $batch->file_hash,
            'template_version' => $batch->template_version,
            'import_mode' => $batch->import_mode,
            'status' => $batch->status,
            'sheet_count' => $batch->sheet_count,
            'total_rows' => $batch->total_rows,
            'valid_rows' => $batch->valid_rows,
            'error_rows' => $batch->error_rows,
            'warning_rows' => $batch->warning_rows,
            'duplicate_rows' => $batch->duplicate_rows,
            'validation_summary' => $batch->validation_summary,
            'uploaded_by' => $batch->uploader->name,
            'uploaded_at' => $batch->uploaded_at,
            'validated_at' => $batch->validated_at,
            'committed_at' => $batch->committed_at,
            'created_at' => $batch->created_at,
        ];
    }

    /**
     * Dapatkan daftar batch untuk history (pagination di controller).
     */
    public function historyQuery()
    {
        return ImportBatch::with('uploader')
            ->orderByDesc('created_at');
    }

    /**
     * Deteksi tipe entitas dari nama sheet.
     */
    private function detectEntityType(string $sheetName): string
    {
        $lower = strtolower(trim($sheetName));
        $map = [
            'categories' => 'category',
            'category' => 'category',
            'subcategories' => 'subcategory',
            'subcategory' => 'subcategory',
            'groups' => 'group',
            'group' => 'group',
            'occupations' => 'occupation',
            'occupation' => 'occupation',
            'skills' => 'skill',
            'skill' => 'skill',
            'occupation_skills' => 'occupation_skill',
            'occupation skills' => 'occupation_skill',
            'education programs' => 'education_program',
            'education_program' => 'education_program',
            'education_programs' => 'education_program',
            'industries' => 'industry',
            'industry' => 'industry',
            'workplace types' => 'workplace_type',
            'workplace_type' => 'workplace_type',
            'workplace_types' => 'workplace_type',
            'occupation educations' => 'occupation_education',
            'occupation_education' => 'occupation_education',
            'occupation_educations' => 'occupation_education',
            'occupation workplaces' => 'occupation_workplace',
            'occupation_workplace' => 'occupation_workplace',
            'occupation_workplaces' => 'occupation_workplace',
        ];

        return $map[$lower] ?? 'unknown';
    }

    /**
     * @return array<int, string>
     */
    private function readHeaders($sheet): array
    {
        $highestColumn = $sheet->getHighestColumn();
        $highestColumnIndex = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::columnIndexFromString($highestColumn);
        $headers = [];

        for ($colIndex = 1; $colIndex <= $highestColumnIndex; $colIndex++) {
            $col = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIndex);
            $cellValue = $sheet->getCell($col . '1')->getValue();
            if ($cellValue !== null && $cellValue !== '') {
                $headers[] = trim((string) $cellValue);
            }
        }

        return $headers;
    }

    /**
     * Kumpulkan kode master dari seluruh workbook agar relasi antar-sheet
     * dapat divalidasi sebelum commit.
     *
     * @return array<string, array<string, true>>
     */
    private function collectWorkbookCodes($spreadsheet): array
    {
        $codes = [];
        $collectable = [
            'category',
            'subcategory',
            'group',
            'occupation',
            'skill',
            'education_program',
            'industry',
            'workplace_type',
        ];

        foreach ($spreadsheet->getAllSheets() as $sheet) {
            $entityType = $this->detectEntityType($sheet->getTitle());

            if (! in_array($entityType, $collectable, true)) {
                continue;
            }

            $headers = $this->readHeaders($sheet);

            if (! in_array('code', $headers, true)) {
                continue;
            }

            $codeColumn = array_search('code', $headers, true);
            $col = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($codeColumn + 1);
            $highestRow = $sheet->getHighestRow();

            for ($row = 2; $row <= $highestRow; $row++) {
                $value = $sheet->getCell($col . $row)->getValue();

                if ($value !== null && trim((string) $value) !== '') {
                    $codes[$entityType][trim((string) $value)] = true;
                }
            }
        }

        return $codes;
    }

    /**
     * @return array<int, array{column_name: string, error_code: string, message: string}>
     */
    private function validateMasterDataRow(string $entityType, array &$row, array $workbookCodes): array
    {
        $errors = [];

        $required = function (string $column, string $label) use (&$row, &$errors) {
            if (! isset($row[$column]) || trim((string) $row[$column]) === '') {
                $errors[] = [
                    'column_name' => $column,
                    'error_code' => 'REQUIRED_FIELD_MISSING',
                    'message' => $label . ' wajib diisi.',
                ];

                return false;
            }

            $row[$column] = trim((string) $row[$column]);

            return true;
        };

        $foreign = function (string $entity, string $code, string $column, string $label) use (&$errors, $workbookCodes) {
            if (! $this->referenceExists($entity, $code, $workbookCodes)) {
                $errors[] = [
                    'column_name' => $column,
                    'error_code' => 'INVALID_FOREIGN_KEY',
                    'message' => $label . ' "' . $code . '" tidak ditemukan pada data master atau workbook.',
                ];
            }
        };

        switch ($entityType) {
            case 'education_program':
                $required('code', 'Kode');
                $required('level', 'Tingkat pendidikan');
                $required('field', 'Bidang studi');
                $required('program_name', 'Nama program');

                if (! empty($row['code']) && EducationProgram::where('code', $row['code'])->exists()) {
                    $errors[] = [
                        'column_name' => 'code',
                        'error_code' => 'DUPLICATE_CODE_IN_DATABASE',
                        'message' => 'Kode program pendidikan sudah ada di database.',
                    ];
                }
                break;

            case 'industry':
                $required('code', 'Kode');
                $required('name', 'Nama');

                if (! empty($row['code']) && Industry::where('code', $row['code'])->exists()) {
                    $errors[] = [
                        'column_name' => 'code',
                        'error_code' => 'DUPLICATE_CODE_IN_DATABASE',
                        'message' => 'Kode industri sudah ada di database.',
                    ];
                }

                if (! empty($row['name']) && Industry::where('name', $row['name'])->exists()) {
                    $errors[] = [
                        'column_name' => 'name',
                        'error_code' => 'DUPLICATE_NAME_IN_DATABASE',
                        'message' => 'Nama industri sudah ada di database.',
                    ];
                }
                break;

            case 'workplace_type':
                $required('code', 'Kode');
                $required('industry_code', 'Kode industri');
                $required('name', 'Nama');

                if (! empty($row['industry_code'])) {
                    $foreign('industry', $row['industry_code'], 'industry_code', 'Industri');
                }

                if (! empty($row['code']) && WorkplaceType::where('code', $row['code'])->exists()) {
                    $errors[] = [
                        'column_name' => 'code',
                        'error_code' => 'DUPLICATE_CODE_IN_DATABASE',
                        'message' => 'Kode tipe tempat kerja sudah ada di database.',
                    ];
                }

                if (! empty($row['name']) && WorkplaceType::where('name', $row['name'])->exists()) {
                    $errors[] = [
                        'column_name' => 'name',
                        'error_code' => 'DUPLICATE_NAME_IN_DATABASE',
                        'message' => 'Nama tipe tempat kerja sudah ada di database.',
                    ];
                }
                break;

            case 'occupation_education':
                $required('occupation_code', 'Kode profesi');
                $required('education_program_code', 'Kode program pendidikan');
                $required('relationship_type', 'Tipe relasi');

                if (! empty($row['occupation_code'])) {
                    $foreign('occupation', $row['occupation_code'], 'occupation_code', 'Profesi');
                }

                if (! empty($row['education_program_code'])) {
                    $foreign('education_program', $row['education_program_code'], 'education_program_code', 'Program pendidikan');
                }

                if (! empty($row['relationship_type'])) {
                    $normalized = $this->normalizeRelationshipType($row['relationship_type']);
                    if (! in_array($normalized, self::RELATIONSHIP_TYPES, true)) {
                        $errors[] = [
                            'column_name' => 'relationship_type',
                            'error_code' => 'INVALID_RELATIONSHIP_TYPE',
                            'message' => 'Tipe relasi harus Formal, Relevant, atau Alternative.',
                        ];
                    } else {
                        $row['relationship_type'] = $normalized;
                    }
                }

                $this->validateSourceCode($row, $errors);

                if (array_key_exists('is_mandatory', $row)) {
                    $parsed = $this->parseBooleanOrNull($row['is_mandatory']);
                    if ($parsed === null) {
                        $errors[] = [
                            'column_name' => 'is_mandatory',
                            'error_code' => 'INVALID_BOOLEAN',
                            'message' => 'is_mandatory harus bernilai benar/salah.',
                        ];
                    } else {
                        $row['is_mandatory'] = $parsed;
                    }
                }
                break;

            case 'occupation_workplace':
                $required('occupation_code', 'Kode profesi');
                $required('workplace_type_code', 'Kode tipe tempat kerja');

                if (! empty($row['occupation_code'])) {
                    $foreign('occupation', $row['occupation_code'], 'occupation_code', 'Profesi');
                }

                if (! empty($row['workplace_type_code'])) {
                    $foreign('workplace_type', $row['workplace_type_code'], 'workplace_type_code', 'Tipe tempat kerja');
                }

                $this->validateSourceCode($row, $errors);
                break;
        }

        return $errors;
    }

    /**
     * @param array<int, array{column_name: string, error_code: string, message: string}> $errors
     */
    private function validateSourceCode(array &$row, array &$errors): void
    {
        if (! isset($row['source_code']) || trim((string) $row['source_code']) === '') {
            return;
        }

        $row['source_code'] = trim((string) $row['source_code']);

        if (! DataSource::where('code', $row['source_code'])->exists()) {
            $errors[] = [
                'column_name' => 'source_code',
                'error_code' => 'INVALID_FOREIGN_KEY',
                'message' => 'Sumber "' . $row['source_code'] . '" tidak ditemukan.',
            ];
        }
    }

    private function referenceExists(string $entityType, string $code, array $workbookCodes): bool
    {
        if (isset($workbookCodes[$entityType][$code])) {
            return true;
        }

        $modelClass = [
            'category' => \App\Models\OccupationCategory::class,
            'subcategory' => \App\Models\OccupationSubcategory::class,
            'group' => \App\Models\OccupationGroup::class,
            'occupation' => Occupation::class,
            'skill' => \App\Models\Skill::class,
            'education_program' => EducationProgram::class,
            'industry' => Industry::class,
            'workplace_type' => WorkplaceType::class,
        ][$entityType] ?? null;

        if (! $modelClass) {
            return false;
        }

        return $modelClass::where('code', $code)->exists();
    }

    private function mappingPairKey(string $entityType, array $row): ?string
    {
        if ($entityType === 'occupation_education') {
            return ($row['occupation_code'] ?? '') . '|' . ($row['education_program_code'] ?? '');
        }

        if ($entityType === 'occupation_workplace') {
            return ($row['occupation_code'] ?? '') . '|' . ($row['workplace_type_code'] ?? '');
        }

        return null;
    }

    private function mappingExists(string $entityType, array $row): bool
    {
        if ($entityType === 'occupation_education') {
            $occupation = Occupation::where('code', $row['occupation_code'] ?? null)->first();
            $program = EducationProgram::where('code', $row['education_program_code'] ?? null)->first();

            return $occupation && $program
                ? OccupationEducation::where('occupation_id', $occupation->id)
                    ->where('education_program_id', $program->id)
                    ->exists()
                : false;
        }

        if ($entityType === 'occupation_workplace') {
            $occupation = Occupation::where('code', $row['occupation_code'] ?? null)->first();
            $workplaceType = WorkplaceType::where('code', $row['workplace_type_code'] ?? null)->first();

            return $occupation && $workplaceType
                ? OccupationWorkplace::where('occupation_id', $occupation->id)
                    ->where('workplace_type_id', $workplaceType->id)
                    ->exists()
                : false;
        }

        return false;
    }

    private function normalizePayload(array $row): array
    {
        foreach ($row as $key => $value) {
            if (is_string($value)) {
                $row[$key] = trim($value);
            }
        }

        return $row;
    }

    private function normalizeRelationshipType(?string $value): ?string
    {
        if ($value === null || trim($value) === '') {
            return null;
        }

        return ucfirst(strtolower(trim($value)));
    }

    private function parseBoolean(mixed $value): bool
    {
        return $this->parseBooleanOrNull($value) ?? false;
    }

    private function parseBooleanOrNull(mixed $value): ?bool
    {
        if (is_bool($value)) {
            return $value;
        }

        if ($value === null || trim((string) $value) === '') {
            return false;
        }

        $normalized = strtolower(trim((string) $value));

        if (in_array($normalized, ['1', 'true', 'ya', 'yes', 'y'], true)) {
            return true;
        }

        if (in_array($normalized, ['0', 'false', 'tidak', 'no', 'n'], true)) {
            return false;
        }

        return null;
    }

    private function resolveSourceId(?string $code): ?int
    {
        if ($code === null || trim($code) === '') {
            return null;
        }

        return DataSource::where('code', trim($code))->value('id');
    }

    /**
     * Generate error report .xlsx.
     */
    public function generateErrorReport(ImportBatch $batch)
    {
        if (! class_exists(\PhpOffice\PhpSpreadsheet\Spreadsheet::class)) {
            throw new \RuntimeException(
                'phpoffice/phpspreadsheet tidak terinstall. Tidak dapat menghasilkan error report .xlsx.'
            );
        }

        $errors = $batch->validationErrors()->get();
        if ($errors->isEmpty()) {
            return null;
        }

        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Error Report');

        $sheet->setCellValue('A1', 'batch_id');
        $sheet->setCellValue('B1', 'sheet_name');
        $sheet->setCellValue('C1', 'row_number');
        $sheet->setCellValue('D1', 'column_name');
        $sheet->setCellValue('E1', 'error_code');
        $sheet->setCellValue('F1', 'severity');
        $sheet->setCellValue('G1', 'message');

        $row = 2;
        foreach ($errors as $e) {
            $sheet->setCellValue('A' . $row, $e->import_batch_id);
            $sheet->setCellValue('B' . $row, $e->sheet_name);
            $sheet->setCellValue('C' . $row, $e->row_number);
            $sheet->setCellValue('D' . $row, $e->column_name ?? '');
            $sheet->setCellValue('E' . $row, $e->error_code);
            $sheet->setCellValue('F' . $row, $e->severity);
            $sheet->setCellValue('G' . $row, $e->message);
            $row++;
        }

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'cp_error_report_');
        $writer->save($tempFile);

        return response()->download($tempFile, 'import_error_report_batch_' . $batch->id . '.xlsx', [
            'Content-Type' => self::ALLOWED_MIME,
        ])->deleteFileAfterSend(true);
    }
}
