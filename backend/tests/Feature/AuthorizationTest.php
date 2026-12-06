<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Shared\Http\Responses\ApiResponse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthorizationTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Membuat route sementara khusus pengujian.
     * Route ini tidak ditambahkan ke routes/api.php.
     */
    protected function setUp(): void
    {
        parent::setUp();

        Route::prefix('api/testing')
            ->middleware(['api', 'auth:sanctum', 'role:admin'])
            ->group(function () {
                Route::get('/admin-only', function () {
                    return ApiResponse::success(
                        ['access' => 'admin'],
                        'Akses Admin diberikan.'
                    );
                });
            });

        Route::prefix('api/testing')
            ->middleware(['api', 'auth:sanctum', 'role:user'])
            ->group(function () {
                Route::get('/user-only', function () {
                    return ApiResponse::success(
                        ['access' => 'user'],
                        'Akses User diberikan.'
                    );
                });
            });
    }

    /**
     * Guest tidak boleh mengakses endpoint Admin.
     */
    public function test_guest_cannot_access_admin_route(): void
    {
        $this->getJson('/api/testing/admin-only')
            ->assertUnauthorized();
    }

    /**
     * User tidak boleh mengakses endpoint Admin.
     */
    public function test_user_cannot_access_admin_route(): void
    {
        $user = User::factory()->create();

        Sanctum::actingAs($user);

        $this->getJson('/api/testing/admin-only')
            ->assertForbidden();
    }

    /**
     * Admin boleh mengakses endpoint Admin.
     */
    public function test_admin_can_access_admin_route(): void
    {
        $admin = User::factory()->create();

        $admin->forceFill([
            'role' => 'admin',
        ])->save();

        Sanctum::actingAs($admin);

        $this->getJson('/api/testing/admin-only')
            ->assertOk()
            ->assertJsonPath('data.access', 'admin');
    }

    /**
     * User boleh mengakses endpoint User.
     */
    public function test_user_can_access_user_route(): void
    {
        $user = User::factory()->create();

        Sanctum::actingAs($user);

        $this->getJson('/api/testing/user-only')
            ->assertOk()
            ->assertJsonPath('data.access', 'user');
    }

    /**
     * Admin tidak otomatis boleh mengakses
     * endpoint khusus User.
     */
    public function test_admin_cannot_access_user_only_route(): void
    {
        $admin = User::factory()->create();

        $admin->forceFill([
            'role' => 'admin',
        ])->save();

        Sanctum::actingAs($admin);

        $this->getJson('/api/testing/user-only')
            ->assertForbidden();
    }

    /**
     * Akun disabled tidak boleh mengakses
     * endpoint yang dilindungi.
     */
    public function test_disabled_user_cannot_access_protected_route(): void
    {
        $user = User::factory()->create();

        $user->forceFill([
            'status' => 'disabled',
        ])->save();

        Sanctum::actingAs($user);

        $this->getJson('/api/testing/user-only')
            ->assertForbidden();
    }
}
