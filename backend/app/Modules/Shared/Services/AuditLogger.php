<?php

namespace App\Modules\Shared\Services;

use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AuditLogger
{
    private const SENSITIVE_FIELDS = [
        'password',
        'remember_token',
        'access_token',
        'api_key',
        'api_secret',
        'credential',
        'secret',
        'token',
    ];

    public function log(
        string $action,
        string $entityType,
        int $entityId,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?int $actorId = null,
        ?Request $request = null
    ): void {
        $auditLog = new AuditLog();
        $auditLog->actor_id = $actorId;
        $auditLog->action = $action;
        $auditLog->entity_type = $entityType;
        $auditLog->entity_id = $entityId;
        $auditLog->old_values = $this->sanitize($oldValues);
        $auditLog->new_values = $this->sanitize($newValues);
        $auditLog->request_id = $request ? $request->attributes->get('request_id') : null;
        $auditLog->ip_address = $request ? $request->ip() : null;
        $auditLog->user_agent = $request ? $request->userAgent() : null;
        $auditLog->created_at = now();
        $auditLog->save();
    }

    private function sanitize(?array $values): ?array
    {
        if ($values === null) {
            return null;
        }

        $sanitized = [];
        foreach ($values as $key => $value) {
            if (is_string($key) && $this->isSensitive($key)) {
                $sanitized[$key] = '***REDACTED***';
            } elseif (is_array($value)) {
                $sanitized[$key] = $this->sanitize($value);
            } else {
                $sanitized[$key] = $value;
            }
        }

        return $sanitized;
    }

    private function isSensitive(string $key): bool
    {
        $lower = Str::lower($key);
        foreach (self::SENSITIVE_FIELDS as $sensitive) {
            if (Str::contains($lower, Str::lower($sensitive))) {
                return true;
            }
        }

        return false;
    }
}
