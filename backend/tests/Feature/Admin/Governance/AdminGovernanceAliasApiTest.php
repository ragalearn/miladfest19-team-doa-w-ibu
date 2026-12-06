<?php

namespace Tests\Feature\Admin\Governance;

use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSubcategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminGovernanceAliasApiTest extends TestCase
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

    public function test_guest_cannot_access_review_pending(): void
    {
        $this->getJson('/api/admin/review')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_review_pending(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/review')
            ->assertForbidden();
    }

    public function test_admin_can_access_review_pending(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/review')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_review_pending_and_pending_alias_return_same_result(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-review-alias',
            'name' => 'Category Review Alias',
            'publication_status' => 'draft',
        ]);

        $response1 = $this->getJson('/api/admin/review')->assertOk();
        $response2 = $this->getJson('/api/admin/review/pending')->assertOk();

        $this->assertSame($response1->json('meta.total'), $response2->json('meta.total'));
        $this->assertSame($response1->json('data'), $response2->json('data'));
    }

    public function test_approve_category_alias_defaults_to_occupation_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-alias-approve',
            'name' => 'Category Alias Approve',
            'publication_status' => 'review',
        ]);

        // Alias route POST /admin/review/{id}/approve defaults entity_type to occupation_category
        $this->postJson('/api/admin/review/' . $category->id . '/approve')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'approved');

        // Verify status is approved, not published (approval != publication)
        $this->assertDatabaseHas('occupation_categories', [
            'id' => $category->id,
            'publication_status' => 'approved',
        ]);
    }

    public function test_approve_does_not_publish(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-approve-not-publish',
            'name' => 'Category Approve Not Publish',
            'publication_status' => 'review',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/approve')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'approved');

        // Must still be not published (separate step)
        $this->assertDatabaseMissing('occupation_categories', [
            'id' => $category->id,
            'publication_status' => 'published',
        ]);
    }

    public function test_approve_non_review_category_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-approve-non-review',
            'name' => 'Category Approve Non Review',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/approve')
            ->assertUnprocessable();
    }

    public function test_archive_category_alias_sets_archived_status(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-alias-archive',
            'name' => 'Category Alias Archive',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/archive')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'archived');

        $this->assertDatabaseHas('occupation_categories', [
            'id' => $category->id,
            'publication_status' => 'archived',
        ]);
    }

    public function test_archive_does_not_hard_delete(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-archive-not-delete',
            'name' => 'Category Archive Not Delete',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/archive')
            ->assertOk();

        // Record still exists with archived status
        $this->assertDatabaseHas('occupation_categories', [
            'id' => $category->id,
            'publication_status' => 'archived',
        ]);
    }

    public function test_archive_non_published_category_returns_422(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-archive-not-published',
            'name' => 'Category Archive Not Published',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/archive')
            ->assertUnprocessable();
    }

    public function test_master_data_archive_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-master-archive',
            'name' => 'Category Master Archive',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/master-data/categories/' . $category->id . '/archive')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'archived');

        $this->assertDatabaseHas('occupation_categories', [
            'id' => $category->id,
            'publication_status' => 'archived',
        ]);
    }

    public function test_master_data_archive_occupation(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-occ-archive',
            'name' => 'Category Occ Archive',
            'publication_status' => 'published',
        ]);
        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-occ-archive',
            'name' => 'Subcategory Occ Archive',
            'publication_status' => 'published',
        ]);
        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'grp-occ-archive',
            'name' => 'Group Occ Archive',
            'publication_status' => 'published',
        ]);
        $occupation = Occupation::create([
            'group_id' => $group->id,
            'code' => 'occ-master-archive',
            'slug' => 'occ-master-archive',
            'name' => 'Occupation Master Archive',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/master-data/occupations/' . $occupation->id . '/archive')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'archived');

        $this->assertDatabaseHas('occupations', [
            'id' => $occupation->id,
            'publication_status' => 'archived',
        ]);
    }

    public function test_master_data_archive_does_not_hard_delete(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-md-archive-not-delete',
            'name' => 'Category MD Archive Not Delete',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/master-data/categories/' . $category->id . '/archive')
            ->assertOk();

        $this->assertDatabaseHas('occupation_categories', [
            'id' => $category->id,
            'publication_status' => 'archived',
        ]);
    }

    public function test_user_cannot_approve_category(): void
    {
        Sanctum::actingAs($this->createUser());

        $category = OccupationCategory::create([
            'code' => 'cat-user-approve',
            'name' => 'Category User Approve',
            'publication_status' => 'review',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/approve')
            ->assertForbidden();
    }

    public function test_user_cannot_archive_category(): void
    {
        Sanctum::actingAs($this->createUser());

        $category = OccupationCategory::create([
            'code' => 'cat-user-archive',
            'name' => 'Category User Archive',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/archive')
            ->assertForbidden();
    }

    public function test_audit_log_recorded_on_approve(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-audit-approve',
            'name' => 'Category Audit Approve',
            'publication_status' => 'review',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/approve')
            ->assertOk();

        $this->assertDatabaseHas('audit_logs', [
            'entity_type' => 'occupation_category',
            'entity_id' => $category->id,
            'action' => 'approve',
        ]);
    }

    public function test_audit_log_recorded_on_archive(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-audit-archive',
            'name' => 'Category Audit Archive',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/review/' . $category->id . '/archive')
            ->assertOk();

        $this->assertDatabaseHas('audit_logs', [
            'entity_type' => 'occupation_category',
            'entity_id' => $category->id,
            'action' => 'archive',
        ]);
    }
}
