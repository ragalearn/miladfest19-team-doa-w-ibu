<?php

namespace Tests\Feature\Public;

use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicOccupationApiTest extends TestCase
{
    use RefreshDatabase;

    private function seedOccupations(): array
    {
        $category = OccupationCategory::create([
            'code' => 'cat-occ',
            'name' => 'Category Occ',
            'publication_status' => 'published',
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-occ',
            'name' => 'Subcategory Occ',
            'publication_status' => 'published',
        ]);

        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'grp-occ',
            'name' => 'Group Occ',
            'publication_status' => 'published',
        ]);

        // Published occupations
        $pub1 = Occupation::create([
            'group_id' => $group->id,
            'code' => 'occ-pub-1',
            'slug' => 'software-engineer',
            'name' => 'Software Engineer',
            'summary' => 'Builds software',
            'publication_status' => 'published',
        ]);
        $pub2 = Occupation::create([
            'group_id' => $group->id,
            'code' => 'occ-pub-2',
            'slug' => 'data-scientist',
            'name' => 'Data Scientist',
            'summary' => 'Analyzes data',
            'publication_status' => 'published',
        ]);

        // Non-published occupations
        Occupation::create([
            'group_id' => $group->id,
            'code' => 'occ-draft',
            'slug' => 'occ-draft',
            'name' => 'Draft Occupation',
            'publication_status' => 'draft',
        ]);
        Occupation::create([
            'group_id' => $group->id,
            'code' => 'occ-review',
            'slug' => 'occ-review',
            'name' => 'Review Occupation',
            'publication_status' => 'review',
        ]);
        Occupation::create([
            'group_id' => $group->id,
            'code' => 'occ-approved',
            'slug' => 'occ-approved',
            'name' => 'Approved Occupation',
            'publication_status' => 'approved',
        ]);
        Occupation::create([
            'group_id' => $group->id,
            'code' => 'occ-archived',
            'slug' => 'occ-archived',
            'name' => 'Archived Occupation',
            'publication_status' => 'archived',
        ]);

        return [
            'category' => $category,
            'subcategory' => $subcategory,
            'group' => $group,
            'pub1' => $pub1,
            'pub2' => $pub2,
        ];
    }

    public function test_listing_shows_only_published_occupations(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations');

        $response->assertOk()
            ->assertJsonCount(2, 'data');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertTrue($codes->contains('occ-pub-1'));
        $this->assertTrue($codes->contains('occ-pub-2'));
    }

    public function test_draft_occupation_excluded_from_listing(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('occ-draft'));
    }

    public function test_review_occupation_excluded_from_listing(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('occ-review'));
    }

    public function test_approved_occupation_excluded_from_listing(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('occ-approved'));
    }

    public function test_archived_occupation_excluded_from_listing(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('occ-archived'));
    }

    public function test_search_by_name(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations?search=Software Engineer');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'software-engineer');
    }

    public function test_search_by_code(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations?search=occ-pub-2');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'occ-pub-2');
    }

    public function test_search_is_case_insensitive(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations?search=SOFTWARE ENGINEER');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'software-engineer');
    }

    public function test_filter_by_group_id(): void
    {
        $data = $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations?group_id=' . $data['group']->id);

        $response->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_filter_by_subcategory_id(): void
    {
        $data = $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations?subcategory_id=' . $data['subcategory']->id);

        $response->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_filter_by_category_id(): void
    {
        $data = $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations?category_id=' . $data['category']->id);

        $response->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_pagination_returns_meta(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations');

        $response->assertOk()
            ->assertJsonStructure([
                'meta' => ['current_page', 'per_page', 'total', 'last_page'],
            ])
            ->assertJsonPath('meta.per_page', 20)
            ->assertJsonPath('meta.total', 2);
    }

    public function test_per_page_cap_at_100(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations?per_page=100');

        $response->assertOk()
            ->assertJsonPath('meta.per_page', 100);
    }

    public function test_invalid_per_page_returns_422(): void
    {
        $this->seedOccupations();

        $this->getJson('/api/public/occupations?per_page=0')->assertStatus(422);
        $this->getJson('/api/public/occupations?per_page=-5')->assertStatus(422);
        $this->getJson('/api/public/occupations?per_page=abc')->assertStatus(422);
    }

    public function test_detail_published_occupation_by_slug(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations/software-engineer');

        $response->assertOk()
            ->assertJsonPath('data.slug', 'software-engineer')
            ->assertJsonPath('data.name', 'Software Engineer')
            ->assertJsonPath('data.group_name', 'Group Occ')
            ->assertJsonPath('data.subcategory_name', 'Subcategory Occ')
            ->assertJsonPath('data.category_name', 'Category Occ');
    }

    public function test_detail_occupation_includes_skills(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations/software-engineer');

        $response->assertOk()
            ->assertJsonStructure(['data' => ['skills']]);
    }

    public function test_detail_unpublished_occupation_returns_404(): void
    {
        $this->seedOccupations();

        $this->getJson('/api/public/occupations/occ-draft')->assertNotFound();
        $this->getJson('/api/public/occupations/occ-review')->assertNotFound();
        $this->getJson('/api/public/occupations/occ-approved')->assertNotFound();
        $this->getJson('/api/public/occupations/occ-archived')->assertNotFound();
    }

    public function test_detail_nonexistent_slug_returns_404(): void
    {
        $this->seedOccupations();

        $this->getJson('/api/public/occupations/does-not-exist')->assertNotFound();
    }

    public function test_response_envelope(): void
    {
        $this->seedOccupations();

        $response = $this->getJson('/api/public/occupations');

        $response->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);

        $this->assertIsString($response->json('request_id'));
    }
}
