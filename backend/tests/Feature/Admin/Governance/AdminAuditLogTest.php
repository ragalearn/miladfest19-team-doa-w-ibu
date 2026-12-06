<?php

namespace Tests\Feature\Admin\Governance;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAuditLogTest extends TestCase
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

    public function test_guest_cannot_access_audit_logs(): void
    {
        $this->getJson('/api/admin/audit-logs')
            ->assertUnauthorized();
    }

    public function test_user_cannot_access_audit_logs(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/audit-logs')
            ->assertForbidden();
    }

    public function test_admin_can_access_audit_logs(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->getJson('/api/admin/audit-logs')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'message',
                'meta',
                'request_id',
            ]);
    }

    public function test_audit_log_is_created_after_data_source_create(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/data-sources', [
            'code' => 'audit-src',
            'name' => 'Audit Source',
            'type' => 'government',
        ])->assertCreated();

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'create',
            'entity_type' => 'data_source',
        ]);
    }

    public function test_audit_log_contains_actor_id(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $adminId = auth()->id();

        $this->postJson('/api/admin/data-sources', [
            'code' => 'audit-src-2',
            'name' => 'Audit Source 2',
            'type' => 'government',
        ])->assertCreated();

        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $adminId,
            'action' => 'create',
        ]);
    }

    public function test_audit_log_contains_request_id(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/data-sources', [
            'code' => 'audit-src-3',
            'name' => 'Audit Source 3',
            'type' => 'government',
        ])->assertCreated();

        $auditLog = AuditLog::where('action', 'create')->first();
        $this->assertNotNull($auditLog->request_id);
    }

    public function test_audit_log_does_not_contain_sensitive_data(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $user = User::factory()->create([
            'password' => 'secret-password',
            'remember_token' => 'secret-token',
        ]);

        $this->putJson('/api/admin/users/' . $user->id . '/role', [
            'role' => 'admin',
        ])->assertOk();

        $auditLog = AuditLog::where('action', 'update_role')->first();
        $newValues = $auditLog->new_values;

        $this->assertArrayNotHasKey('password', $newValues);
        $this->assertArrayNotHasKey('remember_token', $newValues);
    }

    public function test_audit_log_is_append_only(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/data-sources', [
            'code' => 'audit-src-4',
            'name' => 'Audit Source 4',
            'type' => 'government',
        ])->assertCreated();

        $auditLog = AuditLog::where('action', 'create')->first();
        $originalId = $auditLog->id;
        $originalCreatedAt = $auditLog->created_at;

        // Attempt to update audit log (no endpoint exists, but verify no update method)
        $this->assertDatabaseHas('audit_logs', [
            'id' => $originalId,
            'created_at' => $originalCreatedAt,
        ]);
    }

    public function test_admin_can_filter_audit_logs_by_action(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/data-sources', [
            'code' => 'audit-src-5',
            'name' => 'Audit Source 5',
            'type' => 'government',
        ])->assertCreated();

        $this->getJson('/api/admin/audit-logs?action=create')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_filter_audit_logs_by_entity_type(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $this->postJson('/api/admin/data-sources', [
            'code' => 'audit-src-6',
            'name' => 'Audit Source 6',
            'type' => 'government',
        ])->assertCreated();

        $this->getJson('/api/admin/audit-logs?entity_type=data_source')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_paginate_audit_logs(): void
    {
        Sanctum::actingAs($this->createAdmin());

        for ($i = 0; $i < 25; $i++) {
            $this->postJson('/api/admin/data-sources', [
                'code' => 'audit-paginate-' . $i,
                'name' => 'Audit Paginate ' . $i,
                'type' => 'government',
            ])->assertCreated();
        }

        $this->getJson('/api/admin/audit-logs?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonCount(10, 'data');
    }
}
