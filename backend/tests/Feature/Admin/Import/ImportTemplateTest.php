<?php

namespace Tests\Feature\Admin\Import;

use App\Models\ImportBatch;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ImportTemplateTest extends TestCase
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

    public function test_guest_cannot_download_template(): void
    {
        $this->getJson('/api/admin/imports/template')
            ->assertUnauthorized();
    }

    public function test_user_cannot_download_template(): void
    {
        Sanctum::actingAs($this->createUser());

        $this->getJson('/api/admin/imports/template')
            ->assertForbidden();
    }

    public function test_admin_download_template_returns_xlsx(): void
    {
        Sanctum::actingAs($this->createAdmin());

        $response = $this->get('/api/admin/imports/template');

        $response->assertStatus(200)
            ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            ->assertHeader('Content-Disposition', 'attachment; filename=CareerPath_Master_Data_Template_V3.xlsx');
    }
}
