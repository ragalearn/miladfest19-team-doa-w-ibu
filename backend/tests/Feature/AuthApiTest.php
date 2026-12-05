<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test register dengan role default user.
     */
    public function test_user_can_register_with_default_user_role(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'display_name' => 'Raga',
            'email' => 'raga@example.test',
            'password' => 'CareerPath123!',
            'password_confirmation' => 'CareerPath123!',

            // Role admin dari client harus diabaikan.
            'role' => 'admin',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.user.display_name', 'Raga')
            ->assertJsonPath('data.user.email', 'raga@example.test')
            ->assertJsonPath('data.user.role', 'user');

        $this->assertDatabaseHas('users', [
            'name' => 'Raga',
            'email' => 'raga@example.test',
            'role' => 'user',
            'status' => 'active',
        ]);
    }

    /**
     * Test login dan penerbitan Bearer Token.
     */
    public function test_user_can_login_and_receive_bearer_token(): void
    {
        User::factory()->create([
            'email' => 'raga@example.test',
            'password' => 'CareerPath123!',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'raga@example.test',
            'password' => 'CareerPath123!',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.user.email', 'raga@example.test');

        $this->assertNotEmpty(
            $response->json('data.access_token')
        );

        $this->assertNotEmpty(
            $response->json('data.expires_at')
        );

        $userId = User::where(
            'email',
            'raga@example.test'
        )->value('id');

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $userId,
            'name' => 'careerpath-web',
        ]);
    }

    /**
     * Test akun disabled tidak bisa login.
     */
    public function test_disabled_user_cannot_login(): void
    {
        User::factory()->create([
            'email' => 'disabled@example.test',
            'password' => 'CareerPath123!',
            'status' => 'disabled',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'disabled@example.test',
            'password' => 'CareerPath123!',
        ]);

        $response->assertForbidden();

        $this->assertDatabaseCount(
            'personal_access_tokens',
            0
        );
    }

    /**
     * Test akses user, logout, dan pencabutan token.
     */
    public function test_authenticated_user_can_access_me_and_logout(): void
    {
        User::factory()->create([
            'email' => 'raga@example.test',
            'password' => 'CareerPath123!',
        ]);

        // Login.
        $loginResponse = $this->postJson('/api/auth/login', [
            'email' => 'raga@example.test',
            'password' => 'CareerPath123!',
        ]);

        $loginResponse->assertOk();

        $token = $loginResponse->json('data.access_token');

        $this->assertNotEmpty($token);

        // Mengakses identitas pengguna.
        $meResponse = $this->withToken($token)
            ->getJson('/api/me');

        $meResponse->assertOk()
            ->assertJsonPath(
                'data.user.email',
                'raga@example.test'
            );

        // Logout dan mencabut token aktif.
        $logoutResponse = $this->withToken($token)
            ->postJson('/api/auth/logout');

        $logoutResponse->assertOk()
            ->assertJsonPath(
                'message',
                'Logout berhasil.'
            );

        // Memastikan token sudah dihapus dari database.
        $this->assertDatabaseCount(
            'personal_access_tokens',
            0
        );

        // Reset guard agar Laravel melakukan autentikasi ulang.
        Auth::forgetGuards();

        // Token yang sudah dicabut tidak boleh digunakan kembali.
        $revokedTokenResponse = $this->withToken($token)
            ->getJson('/api/me');

        $revokedTokenResponse->assertUnauthorized();
    }
}
