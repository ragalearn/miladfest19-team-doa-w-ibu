<?php

namespace Tests\Feature;

use App\Models\AiConversation;
use App\Models\CareerMatchingRun;
use App\Models\Occupation;
use App\Models\SavedCareer;
use App\Models\User;
use App\Models\UserEducation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** BE02-06 | Pagination seragam (per_page default/maks dari config) dan envelope + request_id. */
class Be02PaginationTest extends TestCase
{
    use RefreshDatabase;

    private function educations(User $u, int $n): void
    {
        for ($i = 1; $i <= $n; $i++) {
            UserEducation::create(['user_id' => $u->id, 'education_level' => "L{$i}"]);
        }
    }

    public function test_default_per_page_is_applied_with_meta(): void
    {
        config(['careerpath.pagination.default_per_page' => 20, 'careerpath.pagination.max_per_page' => 100]);
        $u = User::factory()->create();
        $this->educations($u, 25);

        $this->actingAs($u, 'sanctum')->getJson('/api/me/educations')
            ->assertOk()
            ->assertJsonCount(20, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 20)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonPath('meta.last_page', 2);
    }

    public function test_second_page_and_custom_per_page(): void
    {
        $u = User::factory()->create();
        $this->educations($u, 25);
        $this->actingAs($u, 'sanctum');

        $this->getJson('/api/me/educations?page=2')->assertOk()->assertJsonCount(5, 'data')->assertJsonPath('meta.current_page', 2);
        $this->getJson('/api/me/educations?per_page=10')->assertOk()->assertJsonCount(10, 'data')->assertJsonPath('meta.last_page', 3);
    }

    public function test_per_page_is_capped_at_configured_maximum(): void
    {
        config(['careerpath.pagination.max_per_page' => 10]);
        $u = User::factory()->create();
        $this->educations($u, 12);

        $this->actingAs($u, 'sanctum')->getJson('/api/me/educations?per_page=1000')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.per_page', 10);
    }

    public function test_invalid_per_page_falls_back_to_default(): void
    {
        config(['careerpath.pagination.default_per_page' => 20]);
        $u = User::factory()->create();
        $this->educations($u, 3);
        $this->actingAs($u, 'sanctum');

        foreach (['abc', '0', '-5'] as $bad) {
            $this->getJson("/api/me/educations?per_page={$bad}")->assertOk()->assertJsonPath('meta.per_page', 20);
        }
    }

    public function test_pagination_only_counts_own_rows(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $this->educations($a, 2);
        $this->educations($b, 30);

        $this->actingAs($a, 'sanctum')->getJson('/api/me/educations')->assertJsonPath('meta.total', 2);
    }

    public function test_all_user_list_endpoints_return_paginated_meta(): void
    {
        $u = User::factory()->create();
        $occ = Occupation::create(['name' => 'Job', 'slug' => 'job', 'status' => 'published']);
        SavedCareer::create(['user_id' => $u->id, 'occupation_id' => $occ->id]);
        AiConversation::create(['user_id' => $u->id, 'mode' => 'fallback']);
        CareerMatchingRun::create(['user_id' => $u->id, 'algorithm_version' => 'x', 'input_snapshot' => [], 'status' => 'completed']);
        $this->actingAs($u, 'sanctum');

        foreach (['me/educations', 'me/experiences', 'me/interests', 'saved-careers', 'roadmaps', 'me/roadmaps', 'ai/conversations', 'matching/runs'] as $path) {
            $this->getJson("/api/{$path}")
                ->assertOk()
                ->assertJsonStructure(['data', 'meta' => ['current_page', 'per_page', 'total', 'last_page']]);
        }
    }

    public function test_envelope_contains_request_id_key(): void
    {
        $u = User::factory()->create();

        // request_id diisi middleware BE-01 (attribute) yang diprioritaskan atas header klien,
        // jadi test tidak boleh mengharapkan nilai header diteruskan apa adanya.
        $res = $this->actingAs($u, 'sanctum')->getJson('/api/me/profile', ['X-Request-Id' => 'req-123'])
            ->assertOk()
            ->assertJsonStructure(['data', 'message', 'meta', 'request_id'])
            ->assertJsonMissingPath('success')
            ->assertJsonMissingPath('errors');

        $id = $res->json('request_id');
        $this->assertIsString($id);
        $this->assertNotSame('', $id);

        // Bila server mengirim header X-Request-Id, nilainya harus sama dengan field envelope.
        if ($res->headers->has('X-Request-Id')) {
            $this->assertSame($res->headers->get('X-Request-Id'), $id);
        }
    }

    public function test_validation_error_is_422_with_errors(): void
    {
        $u = User::factory()->create();

        $this->actingAs($u, 'sanctum')->postJson('/api/me/educations', [])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['education_level']]);
    }
}
