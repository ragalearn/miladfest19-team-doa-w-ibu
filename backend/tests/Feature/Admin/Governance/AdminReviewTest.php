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

class AdminReviewTest extends TestCase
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
        $this->getJson('/api/admin/review/pending')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_review_pending(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/review/pending')
            ->assertForbidden();
    }

    public function test_admin_can_access_review_pending(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/review/pending')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_admin_can_submit_category_for_review(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-submit',
            'name' => 'Category Submit',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/submit')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'review');
    }

    public function test_admin_cannot_submit_non_draft_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-not-draft',
            'name' => 'Category Not Draft',
            'publication_status' => 'review',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/submit')
            ->assertUnprocessable();
    }

    public function test_admin_can_approve_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-approve',
            'name' => 'Category Approve',
            'publication_status' => 'review',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/approve')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'approved');
    }

    public function test_admin_can_publish_approved_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-publish',
            'name' => 'Category Publish',
            'publication_status' => 'approved',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/publish')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'published');
    }

    public function test_admin_cannot_publish_non_approved_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-not-approved',
            'name' => 'Category Not Approved',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/publish')
            ->assertUnprocessable();
    }

    public function test_admin_can_reject_review_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-reject',
            'name' => 'Category Reject',
            'publication_status' => 'review',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/reject', [
            'reason' => 'Butuh revisi.',
        ])->assertOk()
         ->assertJsonPath('data.publication_status', 'draft');
    }

    public function test_admin_cannot_reject_without_reason(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-reject-no-reason',
            'name' => 'Category Reject No Reason',
            'publication_status' => 'review',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/reject', [])
            ->assertUnprocessable()
            ->assertJsonStructure(['errors' => ['reason']]);
    }

    public function test_admin_can_archive_published_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-archive',
            'name' => 'Category Archive',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/archive')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'archived');
    }

    public function test_admin_cannot_archive_non_published_category(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-not-archive',
            'name' => 'Category Not Archive',
            'publication_status' => 'draft',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/archive')
            ->assertUnprocessable();
    }

    public function test_invalid_entity_type_is_rejected(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/review/invalid_type/1/submit')
            ->assertUnprocessable()
            ->assertJsonStructure(['errors' => ['entity_type']]);
    }

    public function test_nonexistent_entity_returns_404(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/review/occupation_category/99999/submit')
            ->assertNotFound();
    }

    public function test_subcategory_cannot_be_published_if_category_not_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-parent-draft',
            'name' => 'Category Parent Draft',
            'publication_status' => 'draft',
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-not-published',
            'name' => 'Subcategory Not Published',
            'publication_status' => 'approved',
        ]);

        $this->postJson('/api/admin/review/occupation_subcategory/' . $subcategory->id . '/publish')
            ->assertUnprocessable();
    }

    public function test_group_cannot_be_published_if_subcategory_not_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-parent-published',
            'name' => 'Category Parent Published',
            'publication_status' => 'published',
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-draft',
            'name' => 'Subcategory Draft',
            'publication_status' => 'draft',
        ]);

        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'group-not-published',
            'name' => 'Group Not Published',
            'publication_status' => 'approved',
        ]);

        $this->postJson('/api/admin/review/occupation_group/' . $group->id . '/publish')
            ->assertUnprocessable();
    }

    public function test_occupation_cannot_be_published_if_group_not_published(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-occupation-published',
            'name' => 'Category Occupation Published',
            'publication_status' => 'published',
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-published',
            'name' => 'Subcategory Published',
            'publication_status' => 'published',
        ]);

        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'group-draft',
            'name' => 'Group Draft',
            'publication_status' => 'draft',
        ]);

        $occupation = Occupation::create([
            'group_id' => $group->id,
            'code' => 'occ-not-published',
            'slug' => 'occ-not-published',
            'name' => 'Occupation Not Published',
            'publication_status' => 'approved',
        ]);

        $this->postJson('/api/admin/review/occupation/' . $occupation->id . '/publish')
            ->assertUnprocessable();
    }

    public function test_category_cannot_be_archived_if_has_published_subcategory(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $category = OccupationCategory::create([
            'code' => 'cat-has-published-child',
            'name' => 'Category Has Published Child',
            'publication_status' => 'published',
        ]);

        OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'sub-published-child',
            'name' => 'Subcategory Published Child',
            'publication_status' => 'published',
        ]);

        $this->postJson('/api/admin/review/occupation_category/' . $category->id . '/archive')
            ->assertStatus(409);
    }
}
