<?php

namespace Tests\Feature\Public;

use App\Models\OccupationCategory;
use App\Models\OccupationSubcategory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCategoryApiTest extends TestCase
{
    use RefreshDatabase;

    private function seedCategories(): void
    {
        OccupationCategory::insert([
            [
                'code' => 'technology',
                'name' => 'Teknologi',
                'description' => 'Bidang teknologi dan informatika',
                'publication_status' => 'published',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'health',
                'name' => 'Kesehatan',
                'description' => 'Bidang kesehatan dan medis',
                'publication_status' => 'draft',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'education',
                'name' => 'Pendidikan',
                'description' => 'Bidang pendidikan dan pengajaran',
                'publication_status' => 'review',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'finance',
                'name' => 'Keuangan',
                'description' => 'Bidang keuangan dan perbankan',
                'publication_status' => 'approved',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'agriculture',
                'name' => 'Pertanian',
                'description' => 'Bidang pertanian',
                'publication_status' => 'archived',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        $tech = OccupationCategory::where('code', 'technology')->first();
        $health = OccupationCategory::where('code', 'health')->first();
        $edu = OccupationCategory::where('code', 'education')->first();

        OccupationSubcategory::insert([
            [
                'category_id' => $tech->id,
                'code' => 'software-engineering',
                'name' => 'Rekayasa Perangkat Lunak',
                'publication_status' => 'published',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'category_id' => $tech->id,
                'code' => 'data-science',
                'name' => 'Ilmu Data',
                'publication_status' => 'published',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'category_id' => $tech->id,
                'code' => 'cybersecurity',
                'name' => 'Keamanan Siber',
                'publication_status' => 'draft',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'category_id' => $health->id,
                'code' => 'medicine',
                'name' => 'Kedokteran',
                'publication_status' => 'published',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'category_id' => $edu->id,
                'code' => 'teaching',
                'name' => 'Mengajar',
                'publication_status' => 'published',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function test_guest_can_access_public_categories(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk();
    }

    public function test_authenticated_user_can_access_public_categories(): void
    {
        $this->seedCategories();

        $user = \App\Models\User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/public/categories');

        $response->assertOk();
    }

    public function test_published_categories_appear(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'technology')
            ->assertJsonPath('data.0.name', 'Teknologi');
    }

    public function test_draft_categories_are_excluded(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk();
        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('health'));
    }

    public function test_review_categories_are_excluded(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk();
        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('education'));
    }

    public function test_approved_but_unpublished_categories_are_excluded(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk();
        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('finance'));
    }

    public function test_archived_categories_are_excluded(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk();
        $codes = collect($response->json('data'))->pluck('code');
        $this->assertFalse($codes->contains('agriculture'));
    }

    public function test_search_by_category_name(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories?search=Teknologi');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'technology');
    }

    public function test_search_by_category_code(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories?search=technology');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'technology');
    }

    public function test_search_is_case_insensitive(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories?search=TEKNOLOGI');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'technology');
    }

    public function test_default_pagination_is_20(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk()
            ->assertJsonPath('meta.per_page', 20);
    }

    public function test_maximum_per_page_is_100(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories?per_page=100');

        $response->assertOk()
            ->assertJsonPath('meta.per_page', 100);
    }

    public function test_per_page_above_maximum_returns_422(): void
    {
        $this->seedCategories();

        $this->getJson('/api/public/categories?per_page=1001')
            ->assertStatus(422);
    }

    public function test_invalid_per_page_returns_422(): void
    {
        $this->seedCategories();

        $this->getJson('/api/public/categories?per_page=0')
            ->assertStatus(422);

        $this->getJson('/api/public/categories?per_page=-5')
            ->assertStatus(422);
    }

    public function test_decimal_per_page_returns_422(): void
    {
        $this->seedCategories();

        $this->getJson('/api/public/categories?per_page=1.5')
            ->assertStatus(422);
    }

    public function test_invalid_page_returns_422(): void
    {
        $this->seedCategories();

        $this->getJson('/api/public/categories?page=0')
            ->assertStatus(422);

        $this->getJson('/api/public/categories?page=-1')
            ->assertStatus(422);
    }

    public function test_decimal_page_returns_422(): void
    {
        $this->seedCategories();

        $this->getJson('/api/public/categories?page=1.5')
            ->assertStatus(422);
    }

    public function test_child_count_includes_only_published_subcategories(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk()
            ->assertJsonPath('data.0.code', 'technology')
            ->assertJsonPath('data.0.child_count', 2);
    }

    public function test_empty_result_returns_data_array(): void
    {
        $response = $this->getJson('/api/public/categories?search=nonexistent');

        $response->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonPath('meta.total', 0);
    }

    public function test_response_includes_request_id(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);

        $this->assertIsString($response->json('request_id'));
        $this->assertNotSame('', $response->json('request_id'));
    }

    public function test_response_envelope_follows_apiresponse_convention(): void
    {
        $this->seedCategories();

        $response = $this->getJson('/api/public/categories');

        $response->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta' => ['current_page', 'per_page', 'total', 'last_page'],
                'request_id',
            ]);
    }
}
