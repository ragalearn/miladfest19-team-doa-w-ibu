<?php

namespace Tests\Feature\Public;

use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicTaxonomyApiTest extends TestCase
{
    use RefreshDatabase;

    private function seedTaxonomy(): array
    {
        // Parent categories
        $tech = OccupationCategory::create([
            'code' => 'tech-parent',
            'name' => 'Teknologi Parent',
            'publication_status' => 'published',
        ]);
        $draft = OccupationCategory::create([
            'code' => 'draft-parent',
            'name' => 'Draft Parent',
            'publication_status' => 'draft',
        ]);

        // Published subcategories under published parent
        OccupationSubcategory::insert([
            [
                'category_id' => $tech->id,
                'code' => 'sub-pub-1',
                'name' => 'Sub Published 1',
                'publication_status' => 'published',
            ],
            [
                'category_id' => $tech->id,
                'code' => 'sub-pub-2',
                'name' => 'Sub Published 2',
                'publication_status' => 'published',
            ],
            [
                'category_id' => $tech->id,
                'code' => 'sub-draft',
                'name' => 'Sub Draft',
                'publication_status' => 'draft',
            ],
            [
                'category_id' => $tech->id,
                'code' => 'sub-review',
                'name' => 'Sub Review',
                'publication_status' => 'review',
            ],
            [
                'category_id' => $tech->id,
                'code' => 'sub-approved',
                'name' => 'Sub Approved',
                'publication_status' => 'approved',
            ],
            [
                'category_id' => $tech->id,
                'code' => 'sub-archived',
                'name' => 'Sub Archived',
                'publication_status' => 'archived',
            ],
            [
                'category_id' => $draft->id,
                'code' => 'sub-under-draft-parent',
                'name' => 'Sub Under Draft Parent',
                'publication_status' => 'published',
            ],
        ]);

        // Groups under published subcategory
        $pubSub = OccupationSubcategory::where('category_id', $tech->id)
            ->where('code', 'sub-pub-1')
            ->first();
        OccupationGroup::insert([
            [
                'subcategory_id' => $pubSub->id,
                'code' => 'group-pub-1',
                'name' => 'Group Published 1',
                'publication_status' => 'published',
            ],
            [
                'subcategory_id' => $pubSub->id,
                'code' => 'group-draft',
                'name' => 'Group Draft',
                'publication_status' => 'draft',
            ],
        ]);

        return [
            'tech' => $tech,
            'draft' => $draft,
            'pubSub' => $pubSub,
        ];
    }

    public function test_published_parent_returns_published_children_only(): void
    {
        $data = $this->seedTaxonomy();

        $response = $this->getJson('/api/public/categories/' . $data['tech']->id . '/children');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.code', 'sub-pub-1')
            ->assertJsonPath('data.1.code', 'sub-pub-2');
    }

    public function test_draft_child_is_excluded(): void
    {
        $data = $this->seedTaxonomy();

        $response = $this->getJson('/api/public/categories/' . $data['tech']->id . '/children');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('sub-draft'));
    }

    public function test_review_child_is_excluded(): void
    {
        $data = $this->seedTaxonomy();

        $response = $this->getJson('/api/public/categories/' . $data['tech']->id . '/children');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('sub-review'));
    }

    public function test_approved_child_is_excluded(): void
    {
        $data = $this->seedTaxonomy();

        $response = $this->getJson('/api/public/categories/' . $data['tech']->id . '/children');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('sub-approved'));
    }

    public function test_archived_child_is_excluded(): void
    {
        $data = $this->seedTaxonomy();

        $response = $this->getJson('/api/public/categories/' . $data['tech']->id . '/children');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('sub-archived'));
    }

    public function test_nonexistent_parent_returns_404(): void
    {
        $this->seedTaxonomy();

        $this->getJson('/api/public/categories/99999/children')
            ->assertNotFound();
    }

    public function test_unpublished_parent_returns_404(): void
    {
        $data = $this->seedTaxonomy();

        $this->getJson('/api/public/categories/' . $data['draft']->id . '/children')
            ->assertNotFound();
    }

    public function test_subcategory_groups_filter_by_publication(): void
    {
        $data = $this->seedTaxonomy();

        $response = $this->getJson('/api/public/subcategories/' . $data['pubSub']->id . '/groups');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'group-pub-1');

        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('group-draft'));
    }

    public function test_nonexistent_subcategory_returns_404(): void
    {
        $this->seedTaxonomy();

        $this->getJson('/api/public/subcategories/99999/groups')
            ->assertNotFound();
    }

    public function test_unpublished_subcategory_returns_404(): void
    {
        $data = $this->seedTaxonomy();

        $draftSub = OccupationSubcategory::where('category_id', $data['tech']->id)
            ->where('code', 'sub-draft')
            ->first();

        $this->getJson('/api/public/subcategories/' . $draftSub->id . '/groups')
            ->assertNotFound();
    }

    public function test_children_response_envelope(): void
    {
        $data = $this->seedTaxonomy();

        $response = $this->getJson('/api/public/categories/' . $data['tech']->id . '/children');

        $response->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);

        $this->assertIsString($response->json('request_id'));
    }

    public function test_groups_response_envelope(): void
    {
        $data = $this->seedTaxonomy();

        $response = $this->getJson('/api/public/subcategories/' . $data['pubSub']->id . '/groups');

        $response->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }
}
