<?php

namespace Tests\Feature;

use App\Models\AiConversation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** BE02-06 | Ownership: User A tidak boleh mengakses data User B. */
class Be02OwnershipTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_cannot_read_other_users_ai_conversation(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $conv = AiConversation::create(['user_id' => $a->id, 'title' => 'x', 'mode' => 'fallback']);

        $this->actingAs($b, 'sanctum')->getJson("/api/v1/ai/conversations/{$conv->id}")->assertNotFound();
        $this->actingAs($a, 'sanctum')->getJson("/api/v1/ai/conversations/{$conv->id}")->assertOk();
    }

    public function test_guest_is_unauthorized(): void
    {
        $this->getJson('/api/v1/me/profile')->assertUnauthorized();
    }

    public function test_ai_reply_is_labelled_fallback_not_live(): void
    {
        $u = User::factory()->create();
        $conv = AiConversation::create(['user_id' => $u->id, 'mode' => 'fallback']);

        $this->actingAs($u, 'sanctum')
            ->postJson("/api/v1/ai/conversations/{$conv->id}/messages", ['content' => 'halo'])
            ->assertCreated()
            ->assertJsonPath('data.mode', 'fallback')
            ->assertJsonPath('data.ai_active', false);
    }

    public function test_profile_upsert_and_empty_readiness(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u, 'sanctum')->putJson('/api/v1/me/profile', ['field_of_study' => 'Informatika'])->assertOk();
        $this->getJson('/api/v1/me/readiness')->assertOk()->assertJsonPath('data.ready_for_matching', false);
    }
}
