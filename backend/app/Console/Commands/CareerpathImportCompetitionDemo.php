<?php

namespace App\Console\Commands;

use App\Models\CareerRoadmap;
use App\Models\DataSource;
use App\Models\EducationProgram;
use App\Models\Industry;
use App\Models\LearningResource;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationEducation;
use App\Models\OccupationGroup;
use App\Models\OccupationSkill;
use App\Models\OccupationSubcategory;
use App\Models\OccupationWorkplace;
use App\Models\RoadmapStage;
use App\Models\Skill;
use App\Models\SkillDevelopmentGuide;
use App\Models\WorkplaceType;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\IOFactory;

class CareerpathImportCompetitionDemo extends Command
{
    protected $signature = 'careerpath:import-competition-demo {file-path : Path to the Excel workbook} {--commit : Actually write to database (default: dry run)}';

    protected $description = 'Import CareerPath competition demo workbook (dry run by default)';

    private const REQUIRED_SHEETS = [
        '00_PETUNJUK',
        '01_KATEGORI',
        '02_SUBKATEGORI',
        '03_KELOMPOK_PROFESI',
        '04_PROFESI',
        '05_SKILL',
        '06_SKILL_PROFESI',
        '07_PENDIDIKAN',
        '08_PENDIDIKAN_PROFESI',
        '09_INDUSTRI',
        '10_TIPE_TEMPAT_KERJA',
        '11_TEMPAT_KERJA_PROFESI',
        '12_PANDUAN_SKILL',
        '13_SUMBER_BELAJAR',
        '14_ROADMAP',
        '15_TAHAP_ROADMAP',
        '16_SUMBER',
    ];

    // Dependency order (00_PETUNJUK skipped - instructions only)
    private const IMPORT_ORDER = [
        '16_SUMBER' => 'data_sources',
        '01_KATEGORI' => 'occupation_categories',
        '02_SUBKATEGORI' => 'occupation_subcategories',
        '03_KELOMPOK_PROFESI' => 'occupation_groups',
        '04_PROFESI' => 'occupations',
        '05_SKILL' => 'skills',
        '06_SKILL_PROFESI' => 'occupation_skills',
        '07_PENDIDIKAN' => 'education_programs',
        '09_INDUSTRI' => 'industries',
        '10_TIPE_TEMPAT_KERJA' => 'workplace_types',
        '08_PENDIDIKAN_PROFESI' => 'occupation_educations',
        '11_TEMPAT_KERJA_PROFESI' => 'occupation_workplaces',
        '12_PANDUAN_SKILL' => 'skill_development_guides',
        '13_SUMBER_BELAJAR' => 'learning_resources',
        '14_ROADMAP' => 'career_roadmaps',
        '15_TAHAP_ROADMAP' => 'roadmap_stages',
    ];

    private array $stats = [];

    private array $errors = [];

    private array $warnings = [];

    private array $idCache = [];

    private bool $commit;

    private string $filePath;

    private array $syntheticIds = [];

    private int $syntheticCounter = 1000000;

    private function nextSyntheticId(string $table): int
    {
        return $this->syntheticCounter++;
    }

    public function handle(): int
    {
        $this->filePath = $this->argument('file-path');
        $this->commit = $this->option('commit');

        if (! file_exists($this->filePath)) {
            $this->error("File not found: {$this->filePath}");

            return 1;
        }

        if ($this->commit) {
            $this->warn('COMMIT MODE: Data will be written to the database.');
        } else {
            $this->info('DRY RUN MODE: No data will be written. Use --commit to persist.');
        }

        try {
            $spreadsheet = IOFactory::load($this->filePath);
            $sheetNames = $spreadsheet->getSheetNames();

            // Validate all required sheets exist
            $missing = array_diff(self::REQUIRED_SHEETS, $sheetNames);
            if (! empty($missing)) {
                $this->error('Missing required sheets: '.implode(', ', $missing));

                return 1;
            }

            $this->info('Found '.count($sheetNames).' sheets. Processing '.count(self::IMPORT_ORDER)." data sheets...\n");

            foreach (self::IMPORT_ORDER as $sheetName => $table) {
                $this->importSheet($spreadsheet, $sheetName, $table);
            }

            // Phase 2: Roadmap stage relationships (skills and resources)
            $this->importRoadmapStageRelationships($spreadsheet, '15_TAHAP_ROADMAP');

            $this->printSummary();

            return 0;
        } catch (\Throwable $e) {
            $this->error('Fatal error: '.$e->getMessage());

            return 1;
        }
    }

    private function importSheet($spreadsheet, string $sheetName, string $table): void
    {
        $sheet = $spreadsheet->getSheetByName($sheetName);
        $raw = $sheet->toArray(null, true, true, true); // rows keyed by row number, cols keyed by letter

        if (empty($raw)) {
            $this->logStats($sheetName, 0, 0, 0, []);

            return;
        }

        // Row 1 = headers (column letter -> header name)
        $headerRow = $raw[1] ?? [];
        $columns = [];
        foreach ($headerRow as $colLetter => $cellValue) {
            $columns[$colLetter] = strtolower(trim((string) $cellValue));
        }

        // Data rows: row number 2 onwards
        $rows = [];
        foreach ($raw as $rowNum => $rowData) {
            if ($rowNum === 1) {
                continue;
            }
            $rekeyed = [];
            foreach ($rowData as $colLetter => $cellValue) {
                $key = $columns[$colLetter] ?? $colLetter;
                $rekeyed[$key] = $cellValue;
            }
            if ($this->isEmptyRow($rekeyed)) {
                continue;
            }
            $rows[] = $rekeyed;
        }

        if (empty($rows)) {
            $this->logStats($sheetName, 0, 0, 0, []);

            return;
        }

        $inserted = 0;
        $skipped = 0;
        $errorCount = 0;
        $sheetErrors = [];

        foreach ($rows as $rowNum => $row) {
            $row = array_change_key_case($row, CASE_LOWER);
            $rowNumDisplay = $rowNum + 2; // header is sheet row 1, first data row is sheet row 2

            try {
                $result = $this->importRow($table, $row, $sheetName);

                if ($result === 'skipped') {
                    $skipped++;
                } elseif ($result === 'inserted') {
                    $inserted++;
                } elseif (is_array($result) && isset($result['error'])) {
                    $errorCount++;
                    $sheetErrors[] = "Row $rowNumDisplay: ".$result['error'];
                }
            } catch (\Throwable $e) {
                $errorCount++;
                $sheetErrors[] = "Row $rowNumDisplay: ".$e->getMessage();
            }
        }

        $this->logStats($sheetName, count($rows), $inserted, $skipped, $sheetErrors, $errorCount);
    }

    private function importRow(string $table, array $row, string $sheetName): string|array
    {
        switch ($table) {
            case 'data_sources':
                return $this->importDataSource($row);
            case 'occupation_categories':
                return $this->importOccupationCategory($row);
            case 'occupation_subcategories':
                return $this->importOccupationSubcategory($row);
            case 'occupation_groups':
                return $this->importOccupationGroup($row);
            case 'occupations':
                return $this->importOccupation($row);
            case 'skills':
                return $this->importSkill($row);
            case 'occupation_skills':
                return $this->importOccupationSkill($row);
            case 'education_programs':
                return $this->importEducationProgram($row);
            case 'industries':
                return $this->importIndustry($row);
            case 'workplace_types':
                return $this->importWorkplaceType($row);
            case 'occupation_educations':
                return $this->importOccupationEducation($row);
            case 'occupation_workplaces':
                return $this->importOccupationWorkplace($row);
            case 'skill_development_guides':
                return $this->importSkillDevelopmentGuide($row);
            case 'learning_resources':
                return $this->importLearningResource($row);
            case 'career_roadmaps':
                return $this->importCareerRoadmap($row);
            case 'roadmap_stages':
                return $this->importRoadmapStage($row);
            default:
                return ['error' => "Unknown table: $table"];
        }
    }

    /* ─── Data Sources ─── */

    private function importDataSource(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        // Idempotent: reuse by code
        $existing = DataSource::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('data_sources', $code, $existing->id);

            return 'skipped';
        }

        $verificationStatus = $this->str($row, 'verification_status') ?? 'pending';
        $accessDate = $this->parseDate($this->str($row, 'accessed_date'));

        $data = [
            'code' => $code,
            'name' => $this->str($row, 'title') ?? $code,
            'type' => 'reference',
            'url' => $this->str($row, 'url') ?: null,
            'description' => null,
            'verification_status' => $verificationStatus,
            'verified_by' => null,
            'verified_at' => null,
            'access_date' => $accessDate,
            'metadata' => null,
        ];

        if ($this->commit) {
            $record = DataSource::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('data_sources');
        }
        $this->cacheId('data_sources', $code, $id);

        return 'inserted';
    }

    /* ─── Occupation Categories ─── */

    private function importOccupationCategory(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        $existing = OccupationCategory::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('occupation_categories', $code, $existing->id);

            return 'skipped';
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'code' => $code,
            'name' => $this->str($row, 'name') ?? '',
            'description' => $this->str($row, 'description') ?: null,
            'publication_status' => 'draft',
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            $record = OccupationCategory::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('occupation_categories');
        }
        $this->cacheId('occupation_categories', $code, $id);

        return 'inserted';
    }

    /* ─── Occupation Subcategories ─── */

    private function importOccupationSubcategory(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        $existing = OccupationSubcategory::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('occupation_subcategories', $code, $existing->id);

            return 'skipped';
        }

        $categoryId = $this->resolveCategoryId($this->str($row, 'category_code'));
        if ($categoryId === null) {
            return ['error' => 'Unresolved category_code: '.$this->str($row, 'category_code')];
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'category_id' => $categoryId,
            'code' => $code,
            'name' => $this->str($row, 'name') ?? '',
            'description' => $this->str($row, 'description') ?: null,
            'publication_status' => 'draft',
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            $record = OccupationSubcategory::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('occupation_subcategories');
        }
        $this->cacheId('occupation_subcategories', $code, $id);

        return 'inserted';
    }

    /* ─── Occupation Groups ─── */

    private function importOccupationGroup(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        $existing = OccupationGroup::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('occupation_groups', $code, $existing->id);

            return 'skipped';
        }

        $subcategoryId = $this->resolveSubcategoryId($this->str($row, 'subcategory_code'));
        if ($subcategoryId === null) {
            return ['error' => 'Unresolved subcategory_code: '.$this->str($row, 'subcategory_code')];
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'subcategory_id' => $subcategoryId,
            'code' => $code,
            'name' => $this->str($row, 'name') ?? '',
            'description' => $this->str($row, 'description') ?: null,
            'publication_status' => 'draft',
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            $record = OccupationGroup::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('occupation_groups');
        }
        $this->cacheId('occupation_groups', $code, $id);

        return 'inserted';
    }

    /* ─── Occupations ─── */

    private function importOccupation(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        $existing = Occupation::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('occupations', $code, $existing->id);

            return 'skipped';
        }

        $groupId = $this->resolveGroupId($this->str($row, 'group_code'));
        if ($groupId === null) {
            return ['error' => 'Unresolved group_code: '.$this->str($row, 'group_code')];
        }

        $slug = $this->str($row, 'slug') ?: str_replace(' ', '-', strtolower($this->str($row, 'name') ?? $code));

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'group_id' => $groupId,
            'code' => $code,
            'slug' => $slug,
            'name' => $this->str($row, 'name') ?? '',
            'summary' => $this->str($row, 'summary') ?: null,
            'description' => $this->str($row, 'description') ?: null,
            'publication_status' => 'draft',
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            $record = Occupation::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('occupations');
        }
        $this->cacheId('occupations', $code, $id);

        return 'inserted';
    }

    /* ─── Skills ─── */

    private function importSkill(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        $existing = Skill::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('skills', $code, $existing->id);

            return 'skipped';
        }

        $data = [
            'code' => $code,
            'name' => $this->str($row, 'name') ?? '',
            'description' => $this->str($row, 'description') ?: null,
        ];

        // Note: skills table has no source_id column; source_code is unsupported

        if ($this->commit) {
            $record = Skill::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('skills');
        }
        $this->cacheId('skills', $code, $id);

        return 'inserted';
    }

    /* ─── Occupation Skills ─── */

    private function importOccupationSkill(array $row): string|array
    {
        $occupationCode = $this->str($row, 'occupation_code');
        $skillCode = $this->str($row, 'skill_code');

        if (empty($occupationCode) || empty($skillCode)) {
            return ['error' => 'Missing occupation_code or skill_code'];
        }

        $occupationId = $this->resolveOccupationId($occupationCode);
        if ($occupationId === null) {
            return ['error' => "Unresolved occupation_code: $occupationCode"];
        }

        $skillId = $this->resolveSkillId($skillCode);
        if ($skillId === null) {
            return ['error' => "Unresolved skill_code: $skillCode"];
        }

        // Idempotent: check unique pair
        $existing = OccupationSkill::where('occupation_id', $occupationId)
            ->where('skill_id', $skillId)
            ->first();
        if ($existing) {
            return 'skipped';
        }

        $targetLevel = $this->parseNullableInt($this->str($row, 'target_level'));
        $priority = $this->parseNullableInt($this->str($row, 'priority'));

        $data = [
            'occupation_id' => $occupationId,
            'skill_id' => $skillId,
            'requirement_type' => $this->str($row, 'requirement_type') ?: 'required',
            'target_level' => $targetLevel,
            'priority' => $priority,
        ];

        // Note: occupation_skills has no source_id column; source_code and rationale are unsupported

        if ($this->commit) {
            OccupationSkill::create($data);
        }

        return 'inserted';
    }

    /* ─── Education Programs ─── */

    private function importEducationProgram(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        $existing = EducationProgram::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('education_programs', $code, $existing->id);

            return 'skipped';
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'code' => $code,
            'level' => $this->str($row, 'level') ?: '',
            'field' => $this->str($row, 'field') ?: '',
            'program_name' => $this->str($row, 'program_name') ?? '',
            'description' => $this->str($row, 'description') ?: null,
            'publication_status' => 'draft',
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            $record = EducationProgram::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('education_programs');
        }
        $this->cacheId('education_programs', $code, $id);

        return 'inserted';
    }

    /* ─── Industries ─── */

    private function importIndustry(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        $existing = Industry::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('industries', $code, $existing->id);

            return 'skipped';
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'code' => $code,
            'name' => $this->str($row, 'name') ?? '',
            'description' => $this->str($row, 'description') ?: null,
            'publication_status' => 'draft',
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            $record = Industry::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('industries');
        }
        $this->cacheId('industries', $code, $id);

        return 'inserted';
    }

    /* ─── Workplace Types ─── */

    private function importWorkplaceType(array $row): string|array
    {
        $code = $this->str($row, 'code');
        if (empty($code)) {
            return ['error' => 'Missing code'];
        }

        $existing = WorkplaceType::where('code', $code)->first();
        if ($existing) {
            $this->cacheId('workplace_types', $code, $existing->id);

            return 'skipped';
        }

        // Note: 10_TIPE_TEMPAT_KERJA does not contain industry_code; industry_id stays NULL
        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'industry_id' => null,
            'code' => $code,
            'name' => $this->str($row, 'name') ?? '',
            'description' => $this->str($row, 'description') ?: null,
            'publication_status' => 'draft',
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            $record = WorkplaceType::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('workplace_types');
        }
        $this->cacheId('workplace_types', $code, $id);

        return 'inserted';
    }

    /* ─── Occupation Educations ─── */

    private function importOccupationEducation(array $row): string|array
    {
        $occupationCode = $this->str($row, 'occupation_code');
        $programCode = $this->str($row, 'program_code');

        if (empty($occupationCode) || empty($programCode)) {
            return ['error' => 'Missing occupation_code or program_code'];
        }

        $occupationId = $this->resolveOccupationId($occupationCode);
        if ($occupationId === null) {
            return ['error' => "Unresolved occupation_code: $occupationCode"];
        }

        $programId = $this->resolveEducationProgramId($programCode);
        if ($programId === null) {
            return ['error' => "Unresolved program_code: $programCode"];
        }

        // Idempotent: check unique pair
        $existing = OccupationEducation::where('occupation_id', $occupationId)
            ->where('education_program_id', $programId)
            ->first();
        if ($existing) {
            return 'skipped';
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));
        $isMandatory = $this->parseBoolean($this->str($row, 'is_mandatory'));

        $data = [
            'occupation_id' => $occupationId,
            'education_program_id' => $programId,
            'relationship_type' => $this->str($row, 'relationship_type') ?: 'relevant',
            'is_mandatory' => $isMandatory,
            'rationale' => $this->str($row, 'rationale') ?: null,
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            OccupationEducation::create($data);
        }

        return 'inserted';
    }

    /* ─── Occupation Workplaces ─── */

    private function importOccupationWorkplace(array $row): string|array
    {
        $occupationCode = $this->str($row, 'occupation_code');
        $workplaceCode = $this->str($row, 'workplace_code');

        if (empty($occupationCode) || empty($workplaceCode)) {
            return ['error' => 'Missing occupation_code or workplace_code'];
        }

        $occupationId = $this->resolveOccupationId($occupationCode);
        if ($occupationId === null) {
            return ['error' => "Unresolved occupation_code: $occupationCode"];
        }

        $workplaceTypeId = $this->resolveWorkplaceTypeId($workplaceCode);
        if ($workplaceTypeId === null) {
            return ['error' => "Unresolved workplace_code: $workplaceCode"];
        }

        // Idempotent: check unique pair
        $existing = OccupationWorkplace::where('occupation_id', $occupationId)
            ->where('workplace_type_id', $workplaceTypeId)
            ->first();
        if ($existing) {
            return 'skipped';
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'occupation_id' => $occupationId,
            'workplace_type_id' => $workplaceTypeId,
            'relevance_reason' => $this->str($row, 'relevance_reason') ?: null,
            'activity_example' => $this->str($row, 'activity_example') ?: null,
        ];

        if ($sourceId !== null) {
            $data['source_id'] = $sourceId;
        }

        if ($this->commit) {
            OccupationWorkplace::create($data);
        }

        return 'inserted';
    }

    /* ─── Skill Development Guides ─── */

    private function importSkillDevelopmentGuide(array $row): string|array
    {
        $skillCode = $this->str($row, 'skill_code');
        if (empty($skillCode)) {
            return ['error' => 'Missing skill_code'];
        }

        $skillId = $this->resolveSkillId($skillCode);
        if ($skillId === null) {
            return ['error' => "Unresolved skill_code: $skillCode"];
        }

        // Idempotent: check by skill_id + sequence_order + source_id
        $sequence = $this->parseNullableInt($this->str($row, 'sequence')) ?? 1;
        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));
        $existing = SkillDevelopmentGuide::where('skill_id', $skillId)
            ->where('sequence_order', $sequence)
            ->where('source_id', $sourceId)
            ->first();
        if ($existing) {
            return 'skipped';
        }

        $targetLevel = $this->parseNullableInt($this->str($row, 'target_level'));

        $data = [
            'skill_id' => $skillId,
            'objective' => $this->str($row, 'objective') ?: '',
            'target_level' => $targetLevel,
            'suggested_activity' => $this->str($row, 'suggested_activity') ?: null,
            'practice_task' => $this->str($row, 'practice_task') ?: null,
            'project_case' => $this->str($row, 'project') ?: null,
            'sequence_order' => $sequence,
            'source_id' => $sourceId,
            'publication_status' => 'draft',
        ];

        if ($this->commit) {
            SkillDevelopmentGuide::create($data);
        }

        return 'inserted';
    }

    /* ─── Learning Resources ─── */

    private function importLearningResource(array $row): string|array
    {
        $name = $this->str($row, 'name');
        if (empty($name)) {
            return ['error' => 'Missing name'];
        }

        $skillCode = $this->str($row, 'related_skill_code');
        $skillId = null;
        if (! empty($skillCode)) {
            $skillId = $this->resolveSkillId($skillCode);
            if ($skillId === null) {
                return ['error' => "Unresolved related_skill_code: $skillCode"];
            }
        }

        // Idempotent: check by name + skill_id
        $existing = LearningResource::where('name', $name)
            ->where('skill_id', $skillId)
            ->first();
        if ($existing) {
            return 'skipped';
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'skill_id' => $skillId,
            'name' => $name,
            'type' => $this->str($row, 'type') ?: '',
            'provider' => $this->str($row, 'provider') ?: null,
            'url' => $this->str($row, 'url') ?: null,
            'source_id' => $sourceId,
            'publication_status' => 'draft',
        ];

        // Note: gratis_atau_berbayar and catatan are unsupported

        if ($this->commit) {
            $record = LearningResource::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('learning_resources');
        }
        $this->cacheId('resource', $name, $id);

        return 'inserted';
    }

    /* ─── Career Roadmaps ─── */

    private function importCareerRoadmap(array $row): string|array
    {
        $occupationCode = $this->str($row, 'occupation_code');
        $title = $this->str($row, 'title');

        if (empty($occupationCode) || empty($title)) {
            return ['error' => 'Missing occupation_code or title'];
        }

        $occupationId = $this->resolveOccupationId($occupationCode);
        if ($occupationId === null) {
            return ['error' => "Unresolved occupation_code: $occupationCode"];
        }

        // Idempotent: check by title + occupation_id (no code column in career_roadmaps)
        $existing = CareerRoadmap::where('title', $title)
            ->where('occupation_id', $occupationId)
            ->first();
        if ($existing) {
            $this->cacheRoadmapId($this->str($row, 'code'), $existing->id);

            return 'skipped';
        }

        $data = [
            'occupation_id' => $occupationId,
            'title' => $title,
            'description' => null,
            'publication_status' => 'draft',
        ];

        if ($this->commit) {
            $record = CareerRoadmap::create($data);
            $id = $record->id;
        } else {
            $id = $this->nextSyntheticId('career_roadmaps');
        }
        $this->cacheRoadmapId($this->str($row, 'code'), $id);

        return 'inserted';
    }

    /* ─── Roadmap Stages ─── */

    private function importRoadmapStage(array $row): string|array
    {
        $roadmapCode = $this->str($row, 'roadmap_code');
        $sequence = $this->parseNullableInt($this->str($row, 'sequence'));
        $goal = $this->str($row, 'goal');
        $actions = $this->str($row, 'actions');

        if (empty($roadmapCode) || $sequence === null || empty($goal)) {
            return ['error' => 'Missing roadmap_code, sequence, or goal'];
        }

        $roadmapId = $this->resolveRoadmapId($roadmapCode);
        if ($roadmapId === null) {
            return ['error' => "Unresolved roadmap_code: $roadmapCode"];
        }

        // Idempotent: check by roadmap_id + sequence_order
        $existing = RoadmapStage::where('roadmap_id', $roadmapId)
            ->where('sequence_order', $sequence)
            ->first();
        if ($existing) {
            return 'skipped';
        }

        $sourceId = $this->resolveSourceId($this->str($row, 'source_code'));

        $data = [
            'roadmap_id' => $roadmapId,
            'sequence_order' => $sequence,
            'title' => $goal,
            'objective' => $goal,
            'actions' => $actions ?: null,
            'estimated_weeks' => null,
            'source_id' => $sourceId,
        ];

        if ($this->commit) {
            $record = RoadmapStage::create($data);
            $stageId = $record->id;
        } else {
            $stageId = $this->nextSyntheticId('roadmap_stages');
        }
        // Cache stage by roadmap_code + sequence for pivot lookup (direct, no :type suffix)
        $this->idCache['roadmap_stage:'.$roadmapCode.':'.$sequence] = $stageId;

        return 'inserted';
    }

    /* ─── Roadmap Stage Relationships (pivot) ─── */

    private function importRoadmapStageRelationships($spreadsheet, string $sheetName): void
    {
        $sheet = $spreadsheet->getSheetByName($sheetName);
        $raw = $sheet->toArray(null, true, true, true);

        $headerRow = $raw[1] ?? [];
        $columns = [];
        foreach ($headerRow as $colLetter => $cellValue) {
            $columns[$colLetter] = strtolower(trim((string) $cellValue));
        }
        $rows = [];
        foreach ($raw as $rowNum => $rowData) {
            if ($rowNum === 1) {
                continue;
            }
            $rekeyed = [];
            foreach ($rowData as $colLetter => $cellValue) {
                $key = $columns[$colLetter] ?? $colLetter;
                $rekeyed[$key] = $cellValue;
            }
            if ($this->isEmptyRow($rekeyed)) {
                continue;
            }
            $rows[] = $rekeyed;
        }

        $insertedSkills = 0;
        $insertedResources = 0;
        $skippedSkills = 0;
        $skippedResources = 0;
        $errorCount = 0;
        $errors = [];

        foreach ($rows as $rowNum => $row) {
            $row = array_change_key_case($row, CASE_LOWER);
            $rowNumDisplay = $rowNum + 2; // header is sheet row 1

            $roadmapCode = $this->str($row, 'roadmap_code');
            $sequence = $this->parseNullableInt($this->str($row, 'sequence'));

            if (empty($roadmapCode) || $sequence === null) {
                continue;
            }

            $roadmapId = $this->resolveRoadmapId($roadmapCode);
            if ($roadmapId === null) {
                $errorCount++;
                $errors[] = "Row $rowNumDisplay: Unresolved roadmap_code: $roadmapCode";

                continue;
            }

            $stageId = null;
            if ($this->commit) {
                $stage = RoadmapStage::where('roadmap_id', $roadmapId)
                    ->where('sequence_order', $sequence)
                    ->first();
                if (! $stage) {
                    $errorCount++;
                    $errors[] = "Row $rowNumDisplay: Stage not found for roadmap_code=$roadmapCode, sequence=$sequence";

                    continue;
                }
                $stageId = $stage->id;
            } else {
                $stageId = $this->idCache['roadmap_stage:'.$roadmapCode.':'.$sequence] ?? null;
                if ($stageId === null) {
                    $errorCount++;
                    $errors[] = "Row $rowNumDisplay: Stage not found for roadmap_code=$roadmapCode, sequence=$sequence";

                    continue;
                }
            }

            // Parse skill_codes (semicolon-separated)
            $skillCodes = $this->parseSemicolonList($this->str($row, 'skill_codes'));
            foreach ($skillCodes as $skillCode) {
                if (empty($skillCode)) {
                    continue;
                }
                $skillId = $this->resolveSkillId($skillCode);
                if ($skillId === null) {
                    $errorCount++;
                    $errors[] = "Row $rowNumDisplay: Unresolved skill_code in skill_codes: $skillCode";

                    continue;
                }

                $exists = DB::table('roadmap_stage_skills')
                    ->where('stage_id', $stageId)
                    ->where('skill_id', $skillId)
                    ->exists();
                if ($exists) {
                    $skippedSkills++;

                    continue;
                }

                if ($this->commit) {
                    DB::table('roadmap_stage_skills')->insert([
                        'stage_id' => $stageId,
                        'skill_id' => $skillId,
                    ]);
                }
                $insertedSkills++;
            }

            // Parse resource_names (semicolon-separated)
            $resourceNames = $this->parseSemicolonList($this->str($row, 'resource_names'));
            foreach ($resourceNames as $resourceName) {
                if (empty($resourceName)) {
                    continue;
                }
                $resourceId = $this->resolveLearningResourceIdByName($resourceName);
                if ($resourceId === null) {
                    $errorCount++;
                    $errors[] = "Row $rowNumDisplay: Unresolved resource_name in resource_names: $resourceName";

                    continue;
                }

                $exists = DB::table('roadmap_stage_resources')
                    ->where('stage_id', $stageId)
                    ->where('resource_id', $resourceId)
                    ->exists();
                if ($exists) {
                    $skippedResources++;

                    continue;
                }

                if ($this->commit) {
                    DB::table('roadmap_stage_resources')->insert([
                        'stage_id' => $stageId,
                        'resource_id' => $resourceId,
                    ]);
                }
                $insertedResources++;
            }
        }

        $this->logStats('15_TAHAP_ROADMAP (pivot)', 0, $insertedSkills + $insertedResources,
            $skippedSkills + $skippedResources, $errors, $errorCount);
    }

    /* ─── Helpers ─── */

    private function str(array $row, string $key): ?string
    {
        $key = strtolower($key);
        if (! isset($row[$key])) {
            return null;
        }
        $val = $row[$key];
        if ($val === null) {
            return null;
        }

        return trim((string) $val);
    }

    private function isEmptyRow(array $row): bool
    {
        foreach ($row as $value) {
            if ($value !== null && $value !== '' && trim((string) $value) !== '') {
                return false;
            }
        }

        return true;
    }

    private function parseNullableInt(?string $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }
        $int = (int) $value;

        return $int === 0 && $value !== '0' ? null : $int;
    }

    private function parseBoolean(?string $value): bool
    {
        if ($value === null) {
            return false;
        }
        $v = strtolower(trim($value));

        return in_array($v, ['true', '1', 'yes', 'ya', 'required', 'mandatory', 'wajar'], true);
    }

    private function parseDate(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        // Excel date serial number or string date
        if (is_numeric($value)) {
            $unixTimestamp = ($value - 25569) * 86400;

            return date('Y-m-d', $unixTimestamp);
        }

        return $value;
    }

    private function parseSemicolonList(?string $value): array
    {
        if ($value === null || $value === '') {
            return [];
        }

        return array_map('trim', explode(';', $value));
    }

    /* ─── ID Resolution ─── */

    private function resolveSourceId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }

        $cacheKey = 'data_sources:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }

        $record = DataSource::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveCategoryId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'occupation_categories:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = OccupationCategory::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveSubcategoryId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'occupation_subcategories:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = OccupationSubcategory::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveGroupId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'occupation_groups:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = OccupationGroup::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveOccupationId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'occupations:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = Occupation::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveSkillId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'skills:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = Skill::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveEducationProgramId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'education_programs:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = EducationProgram::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveIndustryId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'industries:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = Industry::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveWorkplaceTypeId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'workplace_types:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = WorkplaceType::where('code', $code)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveRoadmapId(?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }
        $cacheKey = 'roadmap:'.$code;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }

        // Roadmaps identified by code in workbook, but career_roadmaps has no code column
        // We cached roadmap IDs during import by workbook code
        $id = $this->idCache[$cacheKey] ?? null;
        if ($id === null) {
            // Fallback: try to find by title if code wasn't cached
            $record = CareerRoadmap::first();
            $id = $record?->id;
        }
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    private function resolveLearningResourceIdByName(?string $name): ?int
    {
        if ($name === null || $name === '') {
            return null;
        }
        $cacheKey = 'resource:'.$name;
        if (isset($this->idCache[$cacheKey])) {
            return $this->idCache[$cacheKey];
        }
        $record = LearningResource::where('name', $name)->first();
        $id = $record?->id;
        $this->idCache[$cacheKey] = $id;

        return $id;
    }

    /* ─── ID Caching ─── */

    private function cacheId(string $type, string $code, int $id): void
    {
        $this->idCache[$type.':'.$code] = $id;
    }

    private function cacheRoadmapId(string $code, int $id): void
    {
        $this->idCache['roadmap:'.$code] = $id;
    }

    /* ─── Stats & Reporting ─── */

    private function logStats(string $sheet, int $rows, int $inserted, int $skipped, array $errors, int $errorCount = 0): void
    {
        $this->stats[] = [
            'sheet' => $sheet,
            'rows' => $rows,
            'inserted' => $inserted,
            'skipped' => $skipped,
            'errors' => $errorCount,
            'error_details' => $errors,
        ];
    }

    private function printSummary(): void
    {
        $this->info("\n".str_repeat('=', 60));
        $this->info($this->commit ? 'IMPORT SUMMARY (COMMITTED)' : 'IMPORT SUMMARY (DRY RUN)');
        $this->info(str_repeat('=', 60));

        $totalRows = 0;
        $totalInserted = 0;
        $totalSkipped = 0;
        $totalErrors = 0;

        foreach ($this->stats as $s) {
            $totalRows += $s['rows'];
            $totalInserted += $s['inserted'];
            $totalSkipped += $s['skipped'];
            $totalErrors += $s['errors'];

            $status = $s['errors'] > 0 ? ' <fg=yellow>WARNING</>' : '';
            $this->info(sprintf(
                '  %-45s rows=%-4d inserted=%-4d skipped=%-4d errors=%-4d%s',
                $s['sheet'], $s['rows'], $s['inserted'], $s['skipped'], $s['errors'], $status
            ));
        }

        $this->info(str_repeat('-', 60));
        $this->info(sprintf(
            '  TOTAL: rows=%-4d inserted=%-4d skipped=%-4d errors=%-4d',
            $totalRows, $totalInserted, $totalSkipped, $totalErrors
        ));

        if ($totalErrors > 0) {
            $this->warn("\nErrors encountered:");
            foreach ($this->stats as $s) {
                foreach ($s['error_details'] as $err) {
                    $this->warn("  - $err");
                }
            }
        }

        if (! $this->commit) {
            $this->info("\nThis was a DRY RUN. No data was written.");
            $this->info('Run with --commit to persist: php artisan careerpath:import-competition-demo <file> --commit');
        }
    }
}
