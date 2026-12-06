<?php

namespace Tests\Feature;

use Tests\TestCase;

class ApiHealthTest extends TestCase
{
    public function test_health_endpoint_returns_standard_api_response(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'service',
                    'status',
                ],
                'message',
                'meta',
                'request_id',
            ])
            ->assertJsonPath('data.service', 'CareerPath API')
            ->assertJsonPath('data.status', 'ok')
            ->assertJsonPath('message', 'CareerPath API berjalan.');

        $this->assertNotEmpty(
            $response->headers->get('X-Request-ID')
        );

        $this->assertSame(
            $response->json('request_id'),
            $response->headers->get('X-Request-ID')
        );
    }
}
