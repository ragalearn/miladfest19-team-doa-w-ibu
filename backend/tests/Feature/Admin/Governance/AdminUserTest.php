<?php

namespace Tests\Feature\Admin\Governance;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminUserTest extends TestCase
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

    public function test_guest_cannot_access_users_index(): void
    {
        $this->getJson('/api/admin/users')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_users_index(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/users')
            ->assertForbidden();
    }

    public function test_admin_can_access_users_index(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/users')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_admin_can_show_user_detail(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $user = User::factory()->create([
            'name' => 'John Doe',
            'email' => 'john@example.com',
            'role' => 'user',
            'status' => 'active',
        ]);

        $this->getJson('/api/admin/users/' . $user->id)
            ->assertOk()
            ->assertJsonPath('data.name', 'John Doe')
            ->assertJsonPath('data.email', 'john@example.com');
    }

    public function test_admin_cannot_show_nonexistent_user(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/users/99999')
            ->assertNotFound();
    }

    public function test_admin_can_search_users(): void
    {
        Sanctum::actingAs($this->createAdmin());

        User::factory()->create([
            'name' => 'Alice Smith',
            'email' => 'alice@example.com',
        ]);

        User::factory()->create([
            'name' => 'Bob Jones',
            'email' => 'bob@example.com',
        ]);

        $this->getJson('/api/admin/users?search=Alice')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_filter_users_by_role(): void
    {
        Sanctum::actingAs($this->createAdmin());

        User::factory()->create([
            'role' => 'admin',
            'status' => 'active',
        ]);

        User::factory()->create([
            'role' => 'user',
            'status' => 'active',
        ]);

        $this->getJson('/api/admin/users?role=user')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.role', 'user');
    }

    public function test_admin_can_filter_users_by_status(): void
    {
        Sanctum::actingAs($this->createAdmin());

        User::factory()->create([
            'status' => 'disabled',
        ]);

        $this->getJson('/api/admin/users?status=active')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.status', 'active');
    }

    public function test_admin_can_paginate_users(): void
    {
        Sanctum::actingAs($this->createAdmin());

        User::factory()->count(24)->create();

        $this->getJson('/api/admin/users?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonCount(10, 'data');
    }

    public function test_admin_can_update_user_role(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $user = User::factory()->create([
            'role' => 'user',
            'status' => 'active',
        ]);

        $this->putJson('/api/admin/users/' . $user->id . '/role', [
            'role' => 'admin',
        ])->assertOk()
         ->assertJsonPath('data.role', 'admin');
    }

    public function test_admin_cannot_update_role_to_invalid_value(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $user = User::factory()->create([
            'role' => 'user',
        ]);

        $this->putJson('/api/admin/users/' . $user->id . '/role', [
            'role' => 'curator',
        ])->assertUnprocessable();
    }

    public function test_admin_cannot_change_own_role(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->putJson('/api/admin/users/' . auth()->id() . '/role', [
            'role' => 'user',
        ])->assertUnprocessable();
    }

    public function test_admin_cannot_remove_last_admin_role(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $otherAdmin = User::factory()->create();
        $otherAdmin->forceFill(['role' => 'admin'])->save();

        // Two admins exist. Acting admin demotes other admin → leaves 1 active admin → succeeds
        $this->putJson('/api/admin/users/' . $otherAdmin->id . '/role', [
            'role' => 'user',
        ])->assertOk();

        // Now only 1 admin (acting admin). Cannot demote self → 422
        $this->putJson('/api/admin/users/' . auth()->id() . '/role', [
            'role' => 'user',
        ])->assertUnprocessable();
    }

    public function test_admin_can_disable_user(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $user = User::factory()->create([
            'role' => 'user',
            'status' => 'active',
        ]);

        $this->putJson('/api/admin/users/' . $user->id . '/status', [
            'status' => 'disabled',
            'disabled_reason' => 'Pelanggaran kebijakan.',
        ])->assertOk()
         ->assertJsonPath('data.status', 'disabled')
         ->assertJsonPath('data.disabled_reason', 'Pelanggaran kebijakan.');
    }

    public function test_admin_can_enable_user(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $user = User::factory()->create([
            'role' => 'user',
            'status' => 'disabled',
            'disabled_at' => now(),
            'disabled_reason' => 'Test.',
        ]);

        $this->putJson('/api/admin/users/' . $user->id . '/status', [
            'status' => 'active',
        ])->assertOk()
         ->assertJsonPath('data.status', 'active');
    }

    public function test_admin_cannot_disable_own_account(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->putJson('/api/admin/users/' . auth()->id() . '/status', [
            'status' => 'disabled',
        ])->assertUnprocessable();
    }

    public function test_admin_cannot_disable_last_admin(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $otherAdmin = User::factory()->create();
        $otherAdmin->forceFill(['role' => 'admin'])->save();

        // Try to disable the other admin when only 2 admins exist
        // Disabling one leaves 1 active admin, so should succeed
        $this->putJson('/api/admin/users/' . $otherAdmin->id . '/status', [
            'status' => 'disabled',
        ])->assertOk();

        // Now only 1 admin remains (the acting admin), cannot disable self
        $this->putJson('/api/admin/users/' . auth()->id() . '/status', [
            'status' => 'disabled',
        ])->assertUnprocessable();
    }
}
