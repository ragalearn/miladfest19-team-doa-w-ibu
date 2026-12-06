<?php

namespace Tests\Feature\Public;

use App\Models\DataSource;
use App\Models\EducationProgram;
use App\Models\Industry;
use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationEducation;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\OccupationWorkplace;
use App\Models\User;
use App\Models\WorkplaceType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PublicMasterDataReadApiTest extends TestCase
{
    use RefreshDatabase;

    private const PUBLISHED = 'published';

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

    private function seedPublishedOccupation(array $overrides = []): Occupation
    {
        return Occupation::create(array_merge([
            'group_id' => $this->seedPublishedGroup()->id,
            'code' => 'occ-pub-' . uniqid(),
            'slug' => 'occ-pub-' . uniqid(),
            'name' => 'Occupation Published',
            'summary' => 'Published occupation',
            'publication_status' => self::PUBLISHED,
        ], $overrides));
    }

    private function seedPublishedGroup(): OccupationGroup
    {
        $suffix = uniqid();

        $category = OccupationCategory::create([
            'code' => 'cat-pub-' . $suffix,
            'name' => 'Category Pub',
            'publication_status' => self::PUBLISHED,
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-pub-' . $suffix,
            'name' => 'Subcategory Pub',
            'publication_status' => self::PUBLISHED,
        ]);

        return OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'grp-pub-' . $suffix,
            'name' => 'Group Pub',
            'publication_status' => self::PUBLISHED,
        ]);
    }

    private function seedNonPublishedOccupation(string $status): Occupation
    {
        return Occupation::create([
            'group_id' => $this->seedPublishedGroup()->id,
            'code' => 'occ-' . $status . '-' . uniqid(),
            'slug' => 'occ-' . $status . '-' . uniqid(),
            'name' => 'Occupation ' . ucfirst($status),
            'summary' => 'Occupation ' . ucfirst($status),
            'publication_status' => $status,
        ]);
    }

    private function seedIndustry(string $status = self::PUBLISHED, array $overrides = []): Industry
    {
        return Industry::create(array_merge([
            'code' => 'ind-' . uniqid(),
            'name' => 'Industry Test',
            'description' => 'Industry description',
            'publication_status' => $status,
        ], $overrides));
    }

    private function seedWorkplaceType(Industry $industry, string $status = self::PUBLISHED, array $overrides = []): WorkplaceType
    {
        return WorkplaceType::create(array_merge([
            'industry_id' => $industry->id,
            'code' => 'wt-' . uniqid(),
            'name' => 'Workplace Type Test',
            'description' => 'Workplace type description',
            'publication_status' => $status,
        ], $overrides));
    }

    private function seedOccupationWorkplace(Occupation $occupation, WorkplaceType $workplaceType, array $overrides = []): OccupationWorkplace
    {
        return OccupationWorkplace::create(array_merge([
            'occupation_id' => $occupation->id,
            'workplace_type_id' => $workplaceType->id,
            'relevance_reason' => 'Relevant workplace',
            'activity_example' => "Activity one\nActivity two",
            'source_id' => null,
        ], $overrides));
    }

    private function seedEducationProgram(string $status = self::PUBLISHED, array $overrides = []): EducationProgram
    {
        return EducationProgram::create(array_merge([
            'code' => 'ep-' . uniqid(),
            'level' => 'S1',
            'field' => 'Teknik Informatika',
            'program_name' => 'Sarjana Teknik Informatika',
            'description' => 'Program description',
            'publication_status' => $status,
        ], $overrides));
    }

    private function seedOccupationEducation(Occupation $occupation, EducationProgram $program, array $overrides = []): OccupationEducation
    {
        return OccupationEducation::create(array_merge([
            'occupation_id' => $occupation->id,
            'education_program_id' => $program->id,
            'relationship_type' => 'formal',
            'is_mandatory' => true,
            'rationale' => 'Required for this occupation',
            'source_id' => null,
        ], $overrides));
    }

    private function seedDataSource(array $overrides = []): DataSource
    {
        return DataSource::create(array_merge([
            'code' => 'ds-' . uniqid(),
            'name' => 'Test Source',
            'type' => 'reference',
            'url' => null,
            'description' => 'Test data source',
            'verification_status' => 'verified',
            'verified_by' => null,
            'verified_at' => '2026-11-12T08:00:00Z',
            'access_date' => null,
            'metadata' => null,
        ], $overrides));
    }

    /* ========================================================================
       U10 — Workplaces
       ======================================================================== */

    public function test_guest_can_read_workplaces_for_published_occupation(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $industry = $this->seedIndustry();
        $workplaceType = $this->seedWorkplaceType($industry);
        $this->seedOccupationWorkplace($occupation, $workplaceType);

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.industry', $industry->name)
            ->assertJsonPath('data.0.workplace_type', $workplaceType->name)
            ->assertJsonPath('data.0.relevance_reason', 'Relevant workplace')
            ->assertJsonPath('data.0.typical_activities', ['Activity one', 'Activity two']);
    }

    public function test_user_can_read_workplaces_for_published_occupation(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $industry = $this->seedIndustry();
        $workplaceType = $this->seedWorkplaceType($industry);
        $this->seedOccupationWorkplace($occupation, $workplaceType);

        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_occupation_not_found_returns_404(): void
    {
        $this->getJson('/api/occupations/99999/workplaces')->assertNotFound();
    }

    public function test_draft_occupation_returns_404_for_workplaces(): void
    {
        $occupation = $this->seedNonPublishedOccupation('draft');

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')->assertNotFound();
    }

    public function test_review_occupation_returns_404_for_workplaces(): void
    {
        $occupation = $this->seedNonPublishedOccupation('review');

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')->assertNotFound();
    }

    public function test_archived_occupation_returns_404_for_workplaces(): void
    {
        $occupation = $this->seedNonPublishedOccupation('archived');

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')->assertNotFound();
    }

    public function test_unpublished_workplace_not_returned(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $industry = $this->seedIndustry();
        $unpublishedWt = $this->seedWorkplaceType($industry, 'draft');
        $this->seedOccupationWorkplace($occupation, $unpublishedWt);

        $publishedIndustry = $this->seedIndustry();
        $publishedWt = $this->seedWorkplaceType($publishedIndustry);
        $this->seedOccupationWorkplace($occupation, $publishedWt);

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.workplace_type', $publishedWt->name);
    }

    public function test_unpublished_industry_not_returned(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $unpublishedIndustry = $this->seedIndustry('draft');
        $publishedWt = $this->seedWorkplaceType($unpublishedIndustry);
        $this->seedOccupationWorkplace($occupation, $publishedWt);

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_relevance_reason_returned_as_data(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $industry = $this->seedIndustry();
        $workplaceType = $this->seedWorkplaceType($industry);
        $this->seedOccupationWorkplace($occupation, $workplaceType, [
            'relevance_reason' => 'Karena membutuhkan keahlian teknis tinggi.',
        ]);

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')
            ->assertOk()
            ->assertJsonPath('data.0.relevance_reason', 'Karena membutuhkan keahlian teknis tinggi.');
    }

    public function test_activity_example_mapped_to_typical_activities(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $industry = $this->seedIndustry();
        $workplaceType = $this->seedWorkplaceType($industry);
        $this->seedOccupationWorkplace($occupation, $workplaceType, [
            'activity_example' => "Mengelola server\nMengembangkan aplikasi",
        ]);

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')
            ->assertOk()
            ->assertJsonPath('data.0.typical_activities', ['Mengelola server', 'Mengembangkan aplikasi']);
    }

    public function test_occupation_without_workplace_mapping_returns_empty_array(): void
    {
        $occupation = $this->seedPublishedOccupation();

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_workplaces_response_envelope(): void
    {
        $occupation = $this->seedPublishedOccupation();

        $this->getJson('/api/occupations/' . $occupation->id . '/workplaces')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ])
            ->assertJsonPath('message', 'Rekomendasi tempat kerja berhasil diambil');
    }

    /* ========================================================================
       U12 — Education Paths
       ======================================================================== */

    public function test_guest_can_read_education_paths_for_published_occupation(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.program_name', $program->program_name)
            ->assertJsonPath('data.0.relationship_type', 'Formal')
            ->assertJsonPath('data.0.is_mandatory', true);
    }

    public function test_user_can_read_education_paths_for_published_occupation(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program);

        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_occupation_not_found_returns_404_for_education_paths(): void
    {
        $this->getJson('/api/occupations/99999/education-paths')->assertNotFound();
    }

    public function test_unpublished_occupation_returns_404_for_education_paths(): void
    {
        $draft = $this->seedNonPublishedOccupation('draft');
        $review = $this->seedNonPublishedOccupation('review');
        $archived = $this->seedNonPublishedOccupation('archived');

        $this->getJson('/api/occupations/' . $draft->id . '/education-paths')->assertNotFound();
        $this->getJson('/api/occupations/' . $review->id . '/education-paths')->assertNotFound();
        $this->getJson('/api/occupations/' . $archived->id . '/education-paths')->assertNotFound();
    }

    public function test_unpublished_education_program_not_returned(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $unpublishedProgram = $this->seedEducationProgram('draft');
        $this->seedOccupationEducation($occupation, $unpublishedProgram);

        $publishedProgram = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $publishedProgram);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.program_name', $publishedProgram->program_name);
    }

    public function test_formal_relationship_returned_correctly(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program, [
            'relationship_type' => 'formal',
        ]);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonPath('data.0.relationship_type', 'Formal');
    }

    public function test_relevant_relationship_returned_correctly(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program, [
            'relationship_type' => 'relevant',
        ]);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonPath('data.0.relationship_type', 'Relevant');
    }

    public function test_alternative_relationship_returned_correctly(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program, [
            'relationship_type' => 'alternative',
        ]);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonPath('data.0.relationship_type', 'Alternative');
    }

    public function test_mandatory_displayed_as_required(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program, [
            'is_mandatory' => true,
        ]);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonPath('data.0.is_mandatory', true);
    }

    public function test_non_mandatory_displayed_as_recommended(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program, [
            'is_mandatory' => false,
        ]);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonPath('data.0.is_mandatory', false);
    }

    public function test_rationale_returned_as_data(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program, [
            'rationale' => 'Dasar kompetensi wajib untuk lulusan.',
        ]);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonPath('data.0.rationale', 'Dasar kompetensi wajib untuk lulusan.');
    }

    public function test_source_metadata_only_returned_when_available(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $source = $this->seedDataSource();
        $this->seedOccupationEducation($occupation, $program, ['source_id' => $source->id]);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonPath('data.0.source_name', 'Test Source')
            ->assertJsonPath('data.0.verified_at', '2026-11-12T08:00:00Z');
    }

    public function test_source_metadata_null_when_not_available(): void
    {
        $occupation = $this->seedPublishedOccupation();
        $program = $this->seedEducationProgram();
        $this->seedOccupationEducation($occupation, $program, ['source_id' => null]);

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonPath('data.0.source_name', null)
            ->assertJsonPath('data.0.verified_at', null);
    }

    public function test_occupation_without_education_mapping_returns_empty_array(): void
    {
        $occupation = $this->seedPublishedOccupation();

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_education_paths_response_envelope(): void
    {
        $occupation = $this->seedPublishedOccupation();

        $this->getJson('/api/occupations/' . $occupation->id . '/education-paths')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ])
            ->assertJsonPath('message', 'Jalur pendidikan profesi berhasil diambil');
    }
}
